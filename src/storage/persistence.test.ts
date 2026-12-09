import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    clearAllData, getLanguagePreference, getPersonalDataSnapshot, hasPendingChanges,
    restorePersonalData, retryPendingChanges, saveBookmarks, saveLanguage,
    saveLastRead, saveNotes, saveReadingMarker, saveSettings, subscribeToPersistence,
} from './storage';
import { DEFAULT_STORAGE } from './types';

const KEY = 'kuran-app-data';
const LANGUAGE_KEY = 'quran-app-language';
const note = { id: 'qa', surahId: 1, ayahId: 1, ayahNumber: 1, surahName: 'Test',
    content: 'Personal note', createdAt: 1, updatedAt: 2 };
const position = { surahId: 1, ayahId: 1, ayahNumber: 1, surahName: 'Test' };
function denyWrites(keys = [KEY]) {
    const setItem = localStorage.setItem.bind(localStorage);
    return vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
        if (keys.includes(key)) throw new DOMException('full', 'QuotaExceededError');
        setItem(key, value);
    });
}
beforeEach(() => {
    clearAllData(); localStorage.clear();
    localStorage.setItem(KEY, JSON.stringify(DEFAULT_STORAGE));
    vi.spyOn(console, 'error').mockImplementation(() => {});
});
afterEach(() => {
    vi.restoreAllMocks(); retryPendingChanges(); clearAllData(); localStorage.clear();
});

describe('observable personal data persistence', () => {
    it('starts clean and does not write when there is nothing to retry', () => {
        const write = vi.spyOn(localStorage, 'setItem');
        expect(hasPendingChanges()).toBe(false);
        expect(retryPendingChanges()).toBe(true);
        expect(write).not.toHaveBeenCalled();
    });
    it.each([
        ['notes', () => saveNotes([note])],
        ['settings', () => saveSettings({ ...DEFAULT_STORAGE.settings, theme: 'dark' })],
        ['bookmarks', () => saveBookmarks([{ ...position, timestamp: 1 }])],
        ['lastRead', () => saveLastRead(position)],
        ['readingMarker', () => saveReadingMarker(position)],
    ])('notifies failed %s writes and clears only after retry really persists them', (_field, save) => {
        const listener = vi.fn(), unsubscribe = subscribeToPersistence(listener);
        const write = denyWrites();
        try {
            (save as () => void)();
            const expected = getPersonalDataSnapshot();
            expect(hasPendingChanges()).toBe(true);
            expect(listener).toHaveBeenCalled();
            expect(retryPendingChanges()).toBe(false);
            expect(hasPendingChanges()).toBe(true);
            write.mockRestore();
            expect(retryPendingChanges()).toBe(true);
            expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual(expected);
            expect(hasPendingChanges()).toBe(false);
        } finally { unsubscribe(); }
    });
    it('retries the latest edit and deletion together with other pending fields', () => {
        localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_STORAGE, notes: [note] }));
        const write = denyWrites();
        saveNotes([{ ...note, content: 'First edit' }]);
        saveNotes([]);
        saveReadingMarker({ ...position, page: 1, markerX: 12, markerY: 24 });
        saveLastRead({ ...position, page: 1, markerX: 50 });
        write.mockRestore();
        expect(retryPendingChanges()).toBe(true);
        const saved = JSON.parse(localStorage.getItem(KEY)!);
        expect(saved.notes).toEqual([]);
        expect(saved.readingMarker).toMatchObject({ markerX: 12, markerY: 24 });
        expect(saved.lastRead).not.toHaveProperty('markerX');
    });
    it('retains the warning and does not overwrite data if the retry cannot read it', () => {
        const write = denyWrites(); saveNotes([note]); write.mockRestore();
        const getItem = localStorage.getItem.bind(localStorage);
        const read = vi.spyOn(localStorage, 'getItem').mockImplementation(key => {
            if (key === KEY) throw new DOMException('denied', 'SecurityError');
            return getItem(key);
        });
        const writes = vi.spyOn(localStorage, 'setItem');
        expect(retryPendingChanges()).toBe(false);
        expect(writes).not.toHaveBeenCalled();
        expect(hasPendingChanges()).toBe(true);
        read.mockRestore();
        expect(retryPendingChanges()).toBe(true);
        expect(getPersonalDataSnapshot().notes).toEqual([note]);
    });
    it('refuses manual retry over a record that became corrupt without dropping the pending edit', () => {
        const write = denyWrites(); saveNotes([note]); write.mockRestore();
        localStorage.setItem(KEY, '{broken');
        const writes = vi.spyOn(localStorage, 'setItem');
        expect(retryPendingChanges()).toBe(false);
        expect(hasPendingChanges()).toBe(true);
        expect(writes).not.toHaveBeenCalled();
        expect(localStorage.getItem(KEY)).toBe('{broken');
        localStorage.setItem(KEY, JSON.stringify(DEFAULT_STORAGE));
        expect(retryPendingChanges()).toBe(true);
        expect(getPersonalDataSnapshot().notes).toEqual([note]);
    });
    it.each([KEY, LANGUAGE_KEY])('does not report success on a partial retry (%s still fails)', failingKey => {
        const allWrites = denyWrites([KEY, LANGUAGE_KEY]);
        saveNotes([note]); saveLanguage('en');
        allWrites.mockRestore();
        const oneWrite = denyWrites([failingKey]);
        expect(retryPendingChanges()).toBe(false);
        expect(hasPendingChanges()).toBe(true);
        expect(getLanguagePreference()).toBe('en');
        expect(getPersonalDataSnapshot().notes).toEqual([note]);
        oneWrite.mockRestore();
        expect(retryPendingChanges()).toBe(true);
        expect(JSON.parse(localStorage.getItem(KEY)!).notes).toEqual([note]);
        expect(localStorage.getItem(LANGUAGE_KEY)).toBe('en');
    });
    it('does not forget an unsaved language when a successful restore clears the personal patch', () => {
        const write = denyWrites([KEY, LANGUAGE_KEY]);
        saveNotes([note]); saveLanguage('en'); write.mockRestore();
        const languageWrite = denyWrites([LANGUAGE_KEY]);
        restorePersonalData(DEFAULT_STORAGE);
        expect(hasPendingChanges()).toBe(true);
        expect(getPersonalDataSnapshot().notes).toEqual([]);
        languageWrite.mockRestore();
        expect(retryPendingChanges()).toBe(true);
    });
    it('clears pending personal edits after a successful restore and notifies subscribers', () => {
        const write = denyWrites(); saveNotes([note]); write.mockRestore();
        const listener = vi.fn(), unsubscribe = subscribeToPersistence(listener);
        restorePersonalData(DEFAULT_STORAGE);
        expect(hasPendingChanges()).toBe(false);
        expect(listener).toHaveBeenCalledOnce(); unsubscribe();
    });
    it('removes subscriptions without changing the pending edit', () => {
        const listener = vi.fn(), unsubscribe = subscribeToPersistence(listener);
        unsubscribe();
        denyWrites(); saveNotes([note]);
        expect(listener).not.toHaveBeenCalled();
        expect(hasPendingChanges()).toBe(true);
    });
    it('does not create a warning or write for an already persisted language', () => {
        localStorage.setItem(LANGUAGE_KEY, 'tr');
        const write = denyWrites([LANGUAGE_KEY]);
        saveLanguage('tr');
        expect(hasPendingChanges()).toBe(false);
        expect(write).not.toHaveBeenCalled();
    });
    it('can abandon an unsaved language by choosing the already persisted language', () => {
        localStorage.setItem(LANGUAGE_KEY, 'tr');
        denyWrites([LANGUAGE_KEY]);
        saveLanguage('en');
        expect(hasPendingChanges()).toBe(true);
        saveLanguage('tr');
        expect(hasPendingChanges()).toBe(false);
        expect(getLanguagePreference()).toBe('tr');
    });
});
