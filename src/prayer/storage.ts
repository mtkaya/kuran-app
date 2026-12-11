import { isSchedule, type PrayerSchedule } from './protocol';
export const PRAYER_STORAGE_KEY = 'quran-prayer-center-v1';
export interface PrayerPreferences { stateId: number | null; cityId: number | null; automatic: boolean }
export interface PrayerRecord { v: 1; preferences: PrayerPreferences; schedule: PrayerSchedule | null }
export const emptyPrayerRecord = (): PrayerRecord => ({v:1, preferences:{stateId:null, cityId:null, automatic:true}, schedule:null});
const id = (value: unknown) => value === null || typeof value === 'number' && Number.isInteger(value) && value > 0 && value <= 2147483647;
export function loadPrayerRecord(storage: Storage = localStorage): {record: PrayerRecord; warning: boolean} {
    try {
        const raw = storage.getItem(PRAYER_STORAGE_KEY);
        if (!raw) return {record:emptyPrayerRecord(), warning:false};
        if (raw.length > 10000) throw new Error('large-record');
        const value = JSON.parse(raw) as Partial<PrayerRecord>;
        if (value?.v !== 1 || !value.preferences || !id(value.preferences.stateId) || !id(value.preferences.cityId) || typeof value.preferences.automatic !== 'boolean' || value.schedule !== null && !isSchedule(value.schedule)) throw new Error('invalid-record');
        if (value.preferences.cityId && !value.preferences.stateId) throw new Error('invalid-record');
        return {record:{v:1, preferences:{stateId:value.preferences.stateId,cityId:value.preferences.cityId,automatic:value.preferences.automatic}, schedule:value.schedule ?? null}, warning:false};
    } catch { return {record:emptyPrayerRecord(), warning:true}; }
}
export function savePrayerRecord(record: PrayerRecord, storage: Storage = localStorage): boolean {
    try {
        const json = JSON.stringify(record);
        storage.setItem(PRAYER_STORAGE_KEY, json);
        return storage.getItem(PRAYER_STORAGE_KEY) === json;
    } catch { return false; }
}
