import { isSchedule, scheduleView, utf8Length, type PrayerDay, type PrayerSchedule } from './protocol';

export interface Place { id: number; name: string }
export class PrayerError extends Error {
    constructor(public code: string) { super(code); }
}
const record = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null && !Array.isArray(value);
export function parsePlaces(value: unknown): Place[] {
    if (!Array.isArray(value) || value.length > 10000) throw new PrayerError('invalid-response');
    const ids = new Set<number>();
    return value.map(item => {
        if (!record(item) || !Number.isInteger(item.id) || Number(item.id) <= 0 || Number(item.id) > 2147483647 || typeof item.name !== 'string' || !item.name.trim() || item.name.length > 100 || /[\u0000-\u001f]/.test(item.name) || ids.has(Number(item.id))) throw new PrayerError('invalid-response');
        ids.add(Number(item.id)); return {id:Number(item.id), name:item.name};
    });
}

export function prayerApiBase(value: string | undefined, development = false): string | null {
    if (!value?.trim()) return null;
    const url = new URL(value);
    if (url.username || url.password || url.search || url.hash || (url.protocol !== 'https:' && !(development && url.protocol === 'http:' && ['localhost','127.0.0.1'].includes(url.hostname)))) throw new PrayerError('configuration-required');
    return url.href.replace(/\/$/, '');
}

export function createPrayerApi(base: string | null, fetchImpl: typeof fetch = fetch) {
    async function get(path: string, signal: AbortSignal): Promise<unknown> {
        if (!base) throw new PrayerError('configuration-required');
        let response: Response;
        try { response = await fetchImpl(base + path, {signal, credentials:'omit', redirect:'error', headers:{Accept:'application/json'}}); }
        catch (error) { if (signal.aborted) throw error; throw new PrayerError('network'); }
        if (!response.ok) {
            let code = response.status === 429 ? 'upstream-quota' : 'unavailable';
            try {
                const body: unknown = await response.json();
                if (record(body) && ['configuration-required','upstream-auth','upstream-quota'].includes(String(body.error))) code = String(body.error);
            } catch { /* Never display raw server or proxy error pages. */ }
            throw new PrayerError(code);
        }
        const text = await response.text();
        if (text.length > 500000) throw new PrayerError('invalid-response');
        try { return JSON.parse(text); } catch { throw new PrayerError('invalid-response'); }
    }
    return {
        async states(signal: AbortSignal) { return parsePlaces(await get('/states', signal)); },
        async cities(stateId: number, signal: AbortSignal) { return parsePlaces(await get('/cities?stateId=' + stateId, signal)); },
        async month(stateId: number, cityId: number, signal: AbortSignal) { return get(`/month?stateId=${stateId}&cityId=${cityId}`, signal); },
    };
}

export function buildSchedule(raw: unknown, cityId: number, now: number, id: string): PrayerSchedule {
    if (!record(raw) || raw.source !== 'diyanet' || raw.zone !== 'Europe/Istanbul' || !record(raw.city) || raw.city.id !== cityId || typeof raw.city.name !== 'string' || !Array.isArray(raw.days) || !raw.days.length || raw.days.length > 40) throw new PrayerError('invalid-response');
    const skeleton = {v:1 as const, kind:'schedule' as const, id, rev:now, source:'diyanet' as const, zone:'Europe/Istanbul' as const, city:{id:cityId, name:raw.city.name}};
    const all: PrayerDay[] = [];
    for (const day of raw.days) {
        const candidate = {...skeleton, days:[day]};
        if (!isSchedule(candidate)) throw new PrayerError('invalid-response');
        if (all.length && Date.parse(day.date) - Date.parse(all[all.length-1].date) !== 86400000) throw new PrayerError('invalid-response');
        all.push(day);
    }
    const today = all.findIndex(day => new Date(now + day.offset*60000).toISOString().slice(0,10) === day.date);
    if (today < 0) throw new PrayerError('stale');
    const packet: PrayerSchedule = {...skeleton, days:all.slice(today, today + 7)};
    while (utf8Length(JSON.stringify(packet)) > 1024 && packet.days.length > 1) packet.days.pop();
    if (!isSchedule(packet) || scheduleView(packet, now).status !== 'ready') throw new PrayerError('invalid-response');
    return packet;
}
