import { beforeEach, describe, expect, it } from 'vitest';
import { useReadingStore } from './readingStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { getPersonalData, saveNotes, saveSettings } from '../storage/storage';

const marker = {
    surahId: 2,
    ayahId: 0,
    ayahNumber: 45,
    surahName: 'Test',
    page: 7,
    markerX: 35,
    markerY: 60,
    readingMode: 'mushaf' as const,
    mushafEdition: 'diyanet',
};
describe('independent reading positions and v3 migration', () => {
    beforeEach(() => {
        localStorage.clear();
        useReadingStore.setState({ lastRead: null, readingMarker: null });
    });
    it('keeps the fixed marker and its coordinates while automatic reading advances and after reload', () => {
        useReadingStore.getState().setReadingMarker(marker);
        const savedMarker = useReadingStore.getState().readingMarker;
        useReadingStore
            .getState()
            .setLastRead({ ...marker, page: 8, ayahNumber: 49, manual: true });
        expect(useReadingStore.getState().readingMarker).toEqual(savedMarker);
        expect(useReadingStore.getState().lastRead).toMatchObject({ page: 8 });
        expect(useReadingStore.getState().lastRead).not.toHaveProperty(
            'manual',
        );
        expect(useReadingStore.getState().lastRead).not.toHaveProperty(
            'markerX',
        );
        useReadingStore.setState({ lastRead: null, readingMarker: null });
        useReadingStore.getState().hydrate();
        expect(useReadingStore.getState().readingMarker).toEqual(savedMarker);
        expect(useReadingStore.getState().lastRead?.page).toBe(8);
        useReadingStore.getState().clearReadingMarker();
        useReadingStore.getState().hydrate();
        expect(useReadingStore.getState().readingMarker).toBeNull();
        expect(useReadingStore.getState().lastRead?.page).toBe(8);
    });
    it.each([{ manual: true }, { markerX: 10, markerY: 20 }])(
        'preserves a legacy manual marker %j during the first automatic write',
        (flags) => {
            localStorage.setItem(
                'kuran-app-data',
                JSON.stringify({
                    version: 2,
                    settings: { ...DEFAULT_SETTINGS, readingMode: 'mushaf' },
                    bookmarks: [],
                    notes: [],
                    lastRead: { ...marker, ...flags },
                }),
            );
            useReadingStore.getState().hydrate();
            useReadingStore.getState().setLastRead({ ...marker, page: 9 });
            expect(getPersonalData().readingMarker).toMatchObject({
                ...marker,
                ...flags,
                manual: true,
            });
            expect(getPersonalData().lastRead?.page).toBe(9);
        },
    );
    it('merges embedded and separate notes once, keeping the newer note and preserving the original key', () => {
        const note = {
            id: 'n',
            surahId: 1,
            ayahId: 1,
            ayahNumber: 1,
            surahName: 'Test',
            content: 'old',
            createdAt: 1,
            updatedAt: 1,
        };
        const newer = { ...note, content: 'new', updatedAt: 2 };
        localStorage.setItem('kuran-app-notes', JSON.stringify([newer]));
        localStorage.setItem(
            'kuran-app-data',
            JSON.stringify({
                version: 2,
                settings: DEFAULT_SETTINGS,
                notes: [note, { ...note, id: 'other' }],
                bookmarks: [],
                lastRead: null,
            }),
        );
        expect(getPersonalData().notes).toEqual([
            newer,
            { ...note, id: 'other' },
        ]);
        saveSettings(DEFAULT_SETTINGS);
        expect(getPersonalData().version).toBe(3);
        saveNotes([]);
        expect(getPersonalData().notes).toEqual([]);
        expect(JSON.parse(localStorage.getItem('kuran-app-notes')!)).toEqual([
            newer,
        ]);
    });
    it('recognizes a legacy normal-mode flag even if the user later switched to Mushaf', () => {
        localStorage.setItem('kuran-app-data', JSON.stringify({ version: 2,
            settings: { ...DEFAULT_SETTINGS, readingMode: 'mushaf' }, bookmarks: [], notes: [],
            lastRead: { surahId: 2, ayahId: 53, ayahNumber: 46, surahName: 'Test', manual: true },
        }));
        useReadingStore.getState().hydrate();
        expect(useReadingStore.getState().readingMarker).toMatchObject({ ayahNumber: 46, readingMode: 'normal' });
        useReadingStore.getState().setLastRead({ surahId: 2, ayahId: 54, ayahNumber: 47, surahName: 'Test', readingMode: 'normal' });
        useReadingStore.getState().hydrate();
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(47);
        expect(useReadingStore.getState().readingMarker?.ayahNumber).toBe(46);
    });
});
