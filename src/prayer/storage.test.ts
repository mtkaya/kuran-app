import { beforeEach, describe, it, expect, vi } from 'vitest';
import { emptyPrayerRecord, loadPrayerRecord, savePrayerRecord, PRAYER_STORAGE_KEY } from './storage';
import { testSchedule } from './testFixtures';
describe('isolated prayer cache',()=>{
    beforeEach(()=>{localStorage.clear();vi.restoreAllMocks();});
    it('keeps existing Quran records and round trips a validated schedule',()=>{
        localStorage.setItem('quran-reading','keep');
        const record={...emptyPrayerRecord(),schedule:testSchedule()};
        expect(savePrayerRecord(record)).toBe(true);expect(loadPrayerRecord().record).toEqual(record);expect(localStorage.getItem('quran-reading')).toBe('keep');
    });
    it('preserves corrupted or future-version records without silently clearing them',()=>{
        for(const raw of ['broken','{"v":99}','null']) {localStorage.setItem(PRAYER_STORAGE_KEY,raw);expect(loadPrayerRecord().warning).toBe(true);expect(localStorage.getItem(PRAYER_STORAGE_KEY)).toBe(raw);}
    });
    it('reports write failures and supports an explicit safe retry',()=>{
        const record=emptyPrayerRecord();savePrayerRecord(record);
        const old=localStorage.getItem(PRAYER_STORAGE_KEY),write=vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw new DOMException('full','QuotaExceededError');});
        expect(savePrayerRecord({...record,preferences:{...record.preferences,automatic:false}})).toBe(false);expect(localStorage.getItem(PRAYER_STORAGE_KEY)).toBe(old);
        write.mockRestore();expect(savePrayerRecord(record)).toBe(true);
    });
});
