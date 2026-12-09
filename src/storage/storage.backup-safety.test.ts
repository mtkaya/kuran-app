import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    clearAllData,
    getNotes,
    getPersonalDataSnapshot,
    PRE_RESTORE_BACKUP_KEY,
    restorePersonalData,
    saveBookmarks,
    saveLastRead,
    saveNotes,
    saveReadingMarker,
    saveSettings,
} from './storage';
import { DEFAULT_STORAGE, Note } from './types';

const KEY = 'kuran-app-data';
const LEGACY_KEY = 'kuran-app-notes';
const note: Note = {
    id: 'personal-note', surahId: 1, ayahId: 1, ayahNumber: 1,
    surahName: 'Test', content: 'Original personal note', createdAt: 1, updatedAt: 2,
};
const original = () => ({ ...DEFAULT_STORAGE, notes: [note] });
const edited = { ...note, content: 'Pending personal edit', updatedAt: 3 };

function denyMainWrite() {
    const setItem = localStorage.setItem.bind(localStorage);
    return vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
        if (key === KEY) throw new DOMException('full', 'QuotaExceededError');
        setItem(key, value);
    });
}

describe('backup snapshots and failed persistence', () => {
    beforeEach(() => {
        clearAllData();
        localStorage.clear();
        vi.spyOn(console, 'error').mockImplementation(() => {});
    });
    afterEach(() => {
        vi.restoreAllMocks();
        clearAllData();
    });

    it('allows a genuinely empty installation without writing anything', () => {
        const write = vi.spyOn(localStorage, 'setItem');
        expect(getPersonalDataSnapshot()).toEqual(DEFAULT_STORAGE);
        expect(write).not.toHaveBeenCalled();
    });

    it.each([1, 2])('keeps legacy notes and marker migration readable for v%s', version => {
        localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_STORAGE, version, notes: undefined,
            lastRead: { surahId: 1, ayahId: 1, ayahNumber: 1, surahName: 'Test', page: 1, manual: true },
        }));
        localStorage.setItem(LEGACY_KEY, JSON.stringify([note]));
        const write = vi.spyOn(localStorage, 'setItem');
        const snapshot = getPersonalDataSnapshot();
        expect(snapshot.notes).toEqual([note]);
        expect(snapshot.readingMarker).toMatchObject({ page: 1, manual: true });
        expect(snapshot.lastRead).not.toHaveProperty('manual');
        expect(write).not.toHaveBeenCalled();
    });

    it.each([null, 2])('rejects an inaccessible legacy notes key when needed (schema %s)', version => {
        if (version) localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_STORAGE, version }));
        const getItem = localStorage.getItem.bind(localStorage);
        vi.spyOn(localStorage, 'getItem').mockImplementation(key => {
            if (key === LEGACY_KEY) throw new DOMException('denied', 'SecurityError');
            return getItem(key);
        });
        const write = vi.spyOn(localStorage, 'setItem');
        expect(() => getPersonalDataSnapshot()).toThrow();
        expect(() => restorePersonalData(DEFAULT_STORAGE)).toThrow();
        expect(write).not.toHaveBeenCalled();
    });

    it('does not read the stale legacy key after v3 becomes canonical', () => {
        localStorage.setItem(KEY, JSON.stringify(original()));
        const getItem = localStorage.getItem.bind(localStorage);
        vi.spyOn(localStorage, 'getItem').mockImplementation(key => {
            if (key === LEGACY_KEY) throw new DOMException('denied', 'SecurityError');
            return getItem(key);
        });
        expect(getPersonalDataSnapshot().notes).toEqual([note]);
    });

    it.each([
        '', '{broken', 'null', '[]', '{}',
        JSON.stringify({ ...original(), version: 99 }),
        JSON.stringify({ ...original(), notes: {} }),
        JSON.stringify({ ...original(), notes: [note, { broken: true }] }),
        JSON.stringify({ ...original(), bookmarks: [{ broken: true }] }),
        JSON.stringify({ ...original(), lastRead: { broken: true } }),
        JSON.stringify({ ...original(), readingMarker: { broken: true } }),
    ])('refuses a malformed or unsupported main record instead of a partial snapshot (%#)', raw => {
        localStorage.setItem(KEY, raw);
        const write = vi.spyOn(localStorage, 'setItem');
        expect(() => getPersonalDataSnapshot()).toThrow();
        expect(() => restorePersonalData(DEFAULT_STORAGE)).toThrow();
        expect(localStorage.getItem(KEY)).toBe(raw);
        expect(write).not.toHaveBeenCalled();
    });

    it.each(['{broken', '{}', JSON.stringify([note, { broken: true }])])('refuses malformed legacy notes rather than dropping them (%#)', raw => {
        localStorage.setItem(LEGACY_KEY, raw);
        expect(() => getPersonalDataSnapshot()).toThrow();
        expect(localStorage.getItem(LEGACY_KEY)).toBe(raw);
    });

    it('retains failed edits through hydration and retries them on an unrelated successful write', () => {
        const bookmark = { surahId: 1, ayahId: 1, ayahNumber: 1, surahName: 'Test', timestamp: 1 };
        localStorage.setItem(KEY, JSON.stringify({ ...original(), bookmarks: [bookmark] }));
        const write = denyMainWrite();
        saveNotes([edited]);
        expect(getNotes()).toEqual([edited]);
        expect(getPersonalDataSnapshot().notes).toEqual([edited]);
        expect(JSON.parse(localStorage.getItem(KEY)!).notes).toEqual([note]);
        write.mockRestore();
        saveSettings({ ...DEFAULT_STORAGE.settings, theme: 'dark' });
        const persisted = JSON.parse(localStorage.getItem(KEY)!);
        expect(persisted.notes).toEqual([edited]);
        expect(persisted.bookmarks).toEqual([bookmark]);
        expect(persisted.settings.theme).toBe('dark');
    });

    it('includes pending settings, bookmarks, positions and deletions, not only note additions', () => {
        localStorage.setItem(KEY, JSON.stringify(original()));
        const write = denyMainWrite();
        const position = { surahId: 1, ayahId: 1, ayahNumber: 1, surahName: 'Test', page: 1, markerX: 12, markerY: 20, manual: true };
        const bookmarks = [{ surahId: 1, ayahId: 1, ayahNumber: 1, surahName: 'Test', timestamp: 1 }];
        saveNotes([]);
        saveBookmarks(bookmarks);
        saveLastRead(position);
        saveReadingMarker(position);
        saveSettings({ ...DEFAULT_STORAGE.settings, theme: 'dark' });
        const snapshot = getPersonalDataSnapshot();
        expect(snapshot.notes).toEqual([]);
        expect(snapshot.bookmarks).toEqual(bookmarks);
        expect(snapshot.lastRead).not.toHaveProperty('markerX');
        expect(snapshot.readingMarker).toEqual(position);
        expect(snapshot.settings.theme).toBe('dark');
        expect(JSON.parse(localStorage.getItem(KEY)!).notes).toEqual([note]);
        write.mockRestore();
        saveNotes([]);
        expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(snapshot);
    });

    it('does not overwrite inaccessible existing data with defaults on a normal field save', () => {
        const raw = JSON.stringify(original());
        localStorage.setItem(KEY, raw);
        const getItem = localStorage.getItem.bind(localStorage);
        const read = vi.spyOn(localStorage, 'getItem').mockImplementation(key => {
            if (key === KEY) throw new DOMException('denied', 'SecurityError');
            return getItem(key);
        });
        const write = vi.spyOn(localStorage, 'setItem');
        saveSettings({ ...DEFAULT_STORAGE.settings, theme: 'dark' });
        expect(write).not.toHaveBeenCalled();
        expect(() => getPersonalDataSnapshot()).toThrow();
        read.mockRestore();
        expect(localStorage.getItem(KEY)).toBe(raw);
        saveNotes([edited]);
        expect(JSON.parse(localStorage.getItem(KEY)!)).toMatchObject({ notes: [edited], settings: { theme: 'dark' } });
    });

    it('keeps pending edits and the earlier recovery slot if the recovery write fails', () => {
        localStorage.setItem(KEY, JSON.stringify(original()));
        localStorage.setItem(PRE_RESTORE_BACKUP_KEY, 'previous recovery');
        const write = denyMainWrite();
        saveNotes([edited]);
        write.mockRestore();
        const setItem = localStorage.setItem.bind(localStorage);
        vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
            if (key === PRE_RESTORE_BACKUP_KEY) throw new DOMException('full', 'QuotaExceededError');
            setItem(key, value);
        });
        expect(() => restorePersonalData(DEFAULT_STORAGE)).toThrow();
        expect(getPersonalDataSnapshot().notes).toEqual([edited]);
        expect(JSON.parse(localStorage.getItem(KEY)!).notes).toEqual([note]);
        expect(localStorage.getItem(PRE_RESTORE_BACKUP_KEY)).toBe('previous recovery');
    });

    it('clears pending edits only after a successful restore, keeping them in the recovery snapshot', () => {
        localStorage.setItem(KEY, JSON.stringify(original()));
        const write = denyMainWrite();
        saveNotes([edited]);
        write.mockRestore();
        restorePersonalData(DEFAULT_STORAGE, 'tr');
        expect(JSON.parse(localStorage.getItem(PRE_RESTORE_BACKUP_KEY)!)).toMatchObject({ notes: [edited], backupLanguage: 'tr' });
        saveSettings(DEFAULT_STORAGE.settings);
        expect(getNotes()).toEqual([]);
        expect(JSON.parse(localStorage.getItem(KEY)!).notes).toEqual([]);
    });
});
