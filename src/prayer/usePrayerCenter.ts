import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { buildSchedule, createPrayerApi, PrayerError, type Place } from './client';
import { huaweiTransport, syncToHuawei, type HuaweiAvailability, type HuaweiDevice, type HuaweiTransport } from './huawei';
import { loadPrayerRecord, savePrayerRecord, type PrayerPreferences, type PrayerRecord } from './storage';
import { scheduleView } from './protocol';

export function usePrayerCenter(base: string | null, transport: HuaweiTransport = huaweiTransport) {
    const [initial] = useState(() => loadPrayerRecord());
    const [record, setRecord] = useState(initial.record);
    const [saveWarning, setSaveWarning] = useState(initial.warning);
    const [states, setStates] = useState<Place[]>([]), [cities, setCities] = useState<Place[]>([]);
    const [availability, setAvailability] = useState<HuaweiAvailability>({available:false, reason:'loading'});
    const [devices, setDevices] = useState<HuaweiDevice[]>([]), [deviceId, setDeviceId] = useState('');
    const [connecting, setConnecting] = useState(false), [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null), [deviceError, setDeviceError] = useState(false);
    const [syncState, setSyncState] = useState<'idle'|'sending'|'confirmed'|'error'>('idle');
    const [lastConfirmation, setLastConfirmation] = useState<number | null>(null);
    const [now, setNow] = useState(Date.now());
    const recordRef = useRef(record); recordRef.current = record;
    const deviceRef = useRef(deviceId); deviceRef.current = deviceId;
    const mounted = useRef(true), fetchGeneration = useRef(0), syncGeneration = useRef(0), busy = useRef(false);
    const controller = useRef<AbortController | null>(null), autoAttempt = useRef('');
    const cancellation = useRef<Promise<void>>(Promise.resolve());
    const api = useMemo(() => createPrayerApi(base), [base]);
    const [placesAttempt, setPlacesAttempt] = useState(0);
    const commit = useCallback((value: PrayerRecord) => {
        recordRef.current = value; setRecord(value);
        setSaveWarning(!savePrayerRecord(value));
    }, []);
    const cancelTransfer = useCallback(() => {
        syncGeneration.current++; busy.current = false;
        cancellation.current = transport.cancelSync().catch(() => {});
        setSyncState('idle');
    }, [transport]);
    const preferences = record.preferences;
    const schedule = record.schedule?.city.id === preferences.cityId ? record.schedule : null;
    const view = scheduleView(schedule, now);

    useEffect(() => {
        mounted.current = true;
        let active = true;
        void transport.availability().then(value => { if (active) setAvailability(value); }).catch(() => { if(active) setAvailability({available:false, reason:'configuration-required'}); });
        const tick = window.setInterval(() => { if (document.visibilityState !== 'hidden') setNow(Date.now()); }, 1000);
        return () => { mounted.current = false; active = false; window.clearInterval(tick); controller.current?.abort(); syncGeneration.current++; void transport.cancelSync().catch(() => {}); };
    }, [transport]);
    const [online, setOnline] = useState(navigator.onLine);
    useEffect(() => {
        const update = () => setOnline(navigator.onLine);
        const visibility = () => { if(document.visibilityState === 'hidden') cancelTransfer(); else setNow(Date.now()); };
        window.addEventListener('online', update); window.addEventListener('offline', update); document.addEventListener('visibilitychange', visibility);
        return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); document.removeEventListener('visibilitychange', visibility); };
    }, [cancelTransfer]);

    useEffect(() => {
        if (!base) return;
        const abort = new AbortController(); let active = true;
        const timeout = window.setTimeout(() => abort.abort(), 15000);
        void api.states(abort.signal).then(value => { if(active) setStates(value); }).catch(reason => { if(active) setError(reason instanceof PrayerError ? reason.code : 'network'); }).finally(() => window.clearTimeout(timeout));
        return () => { active = false; abort.abort(); window.clearTimeout(timeout); };
    }, [api, base, placesAttempt]);
    useEffect(() => {
        setCities([]);
        if (!base || !preferences.stateId) return;
        const abort = new AbortController(); let active = true;
        const timeout = window.setTimeout(() => abort.abort(), 15000);
        void api.cities(preferences.stateId, abort.signal).then(value => { if(active) setCities(value); }).catch(reason => { if(active) setError(reason instanceof PrayerError ? reason.code : 'network'); }).finally(() => window.clearTimeout(timeout));
        return () => { active = false; abort.abort(); window.clearTimeout(timeout); };
    }, [api, base, preferences.stateId, placesAttempt]);

    const updatePreferences = useCallback((patch: Partial<PrayerPreferences>) => {
        controller.current?.abort(); fetchGeneration.current++; setLoading(false); setError(null); cancelTransfer(); autoAttempt.current = '';
        commit({...recordRef.current, preferences:{...recordRef.current.preferences, ...patch}});
    }, [cancelTransfer, commit]);

    const refresh = useCallback(async () => {
        const selected = recordRef.current.preferences;
        if (!selected.stateId || !selected.cityId || !base) return;
        controller.current?.abort(); const abort = new AbortController(); controller.current = abort;
        const generation = ++fetchGeneration.current;
        setLoading(true); setError(null);
        const timeout = window.setTimeout(() => abort.abort(), 15000);
        try {
            const raw = await api.month(selected.stateId, selected.cityId, abort.signal);
            if (!mounted.current || generation !== fetchGeneration.current || abort.signal.aborted) return;
            const packet = buildSchedule(raw, selected.cityId, Date.now(), crypto.randomUUID());
            cancelTransfer();
            commit({...recordRef.current, schedule:packet}); setNow(Date.now());
        } catch (reason) {
            if (mounted.current && generation === fetchGeneration.current) setError(reason instanceof PrayerError ? reason.code : 'network');
        } finally {
            window.clearTimeout(timeout);
            if (mounted.current && generation === fetchGeneration.current) setLoading(false);
        }
    }, [api, base, cancelTransfer, commit]);
    useEffect(() => { if(preferences.cityId) void refresh(); }, [preferences.cityId, refresh]);
    const localDay = new Date(now + 180*60000).toISOString().slice(0,10);
    const previousDay = useRef(localDay);
    useEffect(() => {
        if(previousDay.current === localDay) return;
        previousDay.current = localDay;
        if(preferences.automatic && document.visibilityState !== 'hidden') void refresh();
    }, [localDay, preferences.automatic, refresh]);

    const connect = async () => {
        if (connecting || !availability.available) return;
        setConnecting(true); setDeviceError(false); cancelTransfer();
        try {
            const result = await transport.devices();
            if (!mounted.current) return;
            const valid = result.devices.filter(device => typeof device.id === 'string' && device.id.length > 0 && device.id.length <= 256 && typeof device.name === 'string' && device.name.length <= 100);
            setDevices(valid); setDeviceId(valid.length === 1 ? valid[0].id : '');
            if (!valid.length) setDeviceError(true);
            autoAttempt.current = '';
        } catch { if(mounted.current) {setDeviceError(true); setDevices([]); setDeviceId('');} }
        finally { if(mounted.current) setConnecting(false); }
    };
    const transfer = useCallback(async () => {
        const packet = recordRef.current.schedule, selected = recordRef.current.preferences, target = deviceRef.current;
        if (busy.current || !packet || packet.city.id !== selected.cityId || !target || !availability.available || document.visibilityState === 'hidden') return;
        busy.current = true; const generation = ++syncGeneration.current;
        autoAttempt.current = packet.id + ':' + target;
        setSyncState('sending');
        try {
            await cancellation.current;
            if (!mounted.current || generation !== syncGeneration.current) return;
            await syncToHuawei(transport, target, packet);
            if (mounted.current && generation === syncGeneration.current && recordRef.current.schedule?.id === packet.id && deviceRef.current === target) { setSyncState('confirmed'); setLastConfirmation(Date.now()); }
        } catch { if(mounted.current && generation === syncGeneration.current) setSyncState('error'); }
        finally { if (generation === syncGeneration.current) busy.current = false; }
    }, [availability.available, transport]);
    useEffect(() => {
        if (preferences.automatic && schedule && deviceId && view.status === 'ready' && document.visibilityState !== 'hidden' && autoAttempt.current !== schedule.id + ':' + deviceId) void transfer();
    }, [preferences.automatic, schedule, deviceId, view.status, transfer]);

    return {record, states, cities, schedule, view, now, online, loading, error, availability, devices, deviceId, deviceError, connecting, syncState, lastConfirmation, saveWarning,
        refresh, connect, transfer,
        retryPlaces: () => { setError(null); setPlacesAttempt(value=>value+1); },
        setDeviceId: (id: string) => { cancelTransfer(); setDeviceId(id); autoAttempt.current = ''; },
        updatePreferences,
        retrySave: () => setSaveWarning(!savePrayerRecord(recordRef.current)),
    };
}
