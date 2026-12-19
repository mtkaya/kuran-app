import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    BackupError,
    createBackup,
    createRecoveryBackup,
    MAX_BACKUP_BYTES,
    parseBackup,
    planRestore,
} from './backup';
import { DEFAULT_STORAGE, StorageSchema } from './types';
import {
    getPersonalData,
    PRE_RESTORE_BACKUP_KEY,
    restorePersonalData,
} from './storage';
import corpus from '../data/ar.json';

const note = {
    id: 'n1',
    surahId: 2,
    ayahId: 10,
    ayahNumber: 3,
    surahName: 'Test',
    content: '<script>private note</script>',
    createdAt: 1,
    updatedAt: 2,
};
const mark = {
    surahId: 2,
    ayahId: 10,
    ayahNumber: 3,
    surahName: 'Test',
    timestamp: 1,
};
const position = {
    ...mark,
    page: 2,
    readingMode: 'mushaf' as const,
    mushafEdition: 'madina',
    markerX: 25,
    markerY: 70,
};
const data = (): StorageSchema => ({
    ...DEFAULT_STORAGE,
    settings: { ...DEFAULT_STORAGE.settings },
    notes: [note],
    bookmarks: [mark],
    lastRead: { ...mark, readingMode: 'normal' },
    readingMarker: { ...position, manual: true },
});
const raw = () => JSON.parse(createBackup(data(), 'tr'));
describe('versioned personal backup', () => {
    it('roundtrips final Diyanet image pages and fixed coordinates without changing old records', () => {
        const original = data();
        original.lastRead = { surahId: 114, ayahId: 6236, ayahNumber: 6, surahName: 'Final fixture', page: 606, readingMode: 'mushaf', mushafEdition: 'diyanet' };
        original.readingMarker = { ...original.lastRead, manual: true, markerX: 25, markerY: 70 };
        const before = JSON.stringify(original);
        expect(parseBackup(createBackup(original, 'tr')).data).toEqual(original);
        expect(JSON.stringify(original)).toBe(before);
        for (const [mode, edition] of [['digital', 'diyanet'], ['normal', 'diyanet'], ['mushaf', 'madina']]) {
            const invalid = JSON.parse(createBackup(original, 'tr'));
            invalid.data.lastRead.readingMode = mode;
            invalid.data.lastRead.mushafEdition = edition;
            expect(() => parseBackup(JSON.stringify(invalid))).toThrow(BackupError);
        }
    });
    it('accepts old backups without the digital font field and roundtrips explicit new choices', () => {
        const legacy = raw();
        delete legacy.data.settings.digitalArabicFont;
        expect(parseBackup(JSON.stringify(legacy)).data.settings.digitalArabicFont).toBeUndefined();
        const original = data();
        original.settings.digitalArabicFont = 'Amiri Quran';
        expect(parseBackup(createBackup(original, 'tr')).data).toEqual(original);
    });
    it.each([null, 42, '', '   '])('rejects a malformed explicit digital font preference: %s', font => {
        const backup = raw();
        backup.data.settings.digitalArabicFont = font;
        expect(() => parseBackup(JSON.stringify(backup))).toThrow(BackupError);
    });
    it('does not export unknown fields inherited from older stored objects', () => {
        const original = data();
        const withExtra = {
            ...note,
            text_arabic: 'unexpected field',
            privateUnrelatedField: 'do not export',
        };
        original.notes = [withExtra];
        const text = createBackup(original, 'tr');
        expect(text).not.toContain('text_arabic');
        expect(text).not.toContain('privateUnrelatedField');
        expect(parseBackup(text).data.notes).toEqual([note]);
    });
    beforeEach(() => localStorage.clear());
    afterEach(() => vi.restoreAllMocks());
    it('roundtrips Unicode and untrusted note text without including scripture or audio', () => {
        const original = data();
        original.notes[0] = { ...note, content: 'Kişisel not 📝 — تذكير' };
        const text = createBackup(original, 'tr');
        expect(parseBackup(text).data).toEqual(original);
        expect(text).not.toContain('text_arabic');
        expect(text).not.toContain('text_meal');
        expect(text).not.toContain('audio');
    });
    it('validates all 114 surah boundaries against the bundled 6236-verse structure', () => {
        expect(corpus.data.surahs).toHaveLength(114);
        expect(
            corpus.data.surahs.reduce(
                (sum, surah) => sum + surah.ayahs.length,
                0,
            ),
        ).toBe(6236);
        for (const surah of corpus.data.surahs) {
            const last = surah.ayahs[surah.ayahs.length - 1];
            const backup = raw();
            backup.data.bookmarks = [
                {
                    ...mark,
                    surahId: surah.number,
                    ayahId: last.number,
                    ayahNumber: surah.ayahs.length,
                },
            ];
            expect(() => parseBackup(JSON.stringify(backup))).not.toThrow();
            backup.data.bookmarks[0].ayahNumber++;
            expect(() => parseBackup(JSON.stringify(backup))).toThrow(
                BackupError,
            );
        }
    });
    it.each(['{broken', '[]', 'null', '{}'])(
        'rejects malformed or unrelated JSON: %s',
        (text) => {
            expect(() => parseBackup(text)).toThrow(BackupError);
        },
    );
    it.each([
        (b: ReturnType<typeof raw>) => {
            b.version = 99;
        },
        (b: ReturnType<typeof raw>) => {
            b.data.version = 99;
        },
    ])('rejects future versions', (mutate) => {
        const backup = raw();
        mutate(backup);
        try {
            parseBackup(JSON.stringify(backup));
            throw Error('accepted');
        } catch (error) {
            expect(error).toMatchObject({ code: 'unsupported' });
        }
    });
    it.each([
        (b: ReturnType<typeof raw>) => {
            b.data.notes[0].ayahId = 0;
        },
        (b: ReturnType<typeof raw>) => {
            b.data.notes[0].surahId = 115;
        },
        (b: ReturnType<typeof raw>) => {
            b.data.bookmarks[0].ayahId = 5;
        },
        (b: ReturnType<typeof raw>) => {
            b.data.notes.push(b.data.notes[0]);
        },
        (b: ReturnType<typeof raw>) => {
            b.data.bookmarks.push(b.data.bookmarks[0]);
        },
        (b: ReturnType<typeof raw>) => {
            b.data.readingMarker.page = 605;
        },
        (b: ReturnType<typeof raw>) => {
            b.data.readingMarker.markerX = 101;
        },
        (b: ReturnType<typeof raw>) => {
            b.data.readingMarker.readingMode = 'unknown';
        },
        (b: ReturnType<typeof raw>) => {
            b.data.settings.theme = 'invalid';
        },
        (b: ReturnType<typeof raw>) => {
            b.data.settings.arabicFontSize = 1000;
        },
        (b: ReturnType<typeof raw>) => {
            b.data.notes[0].updatedAt = -1;
        },
        (b: ReturnType<typeof raw>) => {
            b.language = 'unknown';
        },
    ])(
        'rejects invalid fields and duplicate records before any write',
        (mutate) => {
            const backup = raw();
            mutate(backup);
            expect(() => parseBackup(JSON.stringify(backup))).toThrow(
                BackupError,
            );
            expect(localStorage.length).toBe(0);
        },
    );
    it('enforces the byte limit, including multibyte characters', () => {
        expect(() => parseBackup('ş'.repeat(MAX_BACKUP_BYTES / 2 + 1))).toThrow(
            expect.objectContaining({ code: 'tooLarge' }),
        );
    });
    it('merges collections by identity with the newer entry winning; ties keep current data', () => {
        const current = data(),
            incoming = data();
        incoming.notes = [
            { ...note, content: 'new', updatedAt: 3 },
            { ...note, id: 'n2' },
        ];
        incoming.bookmarks = [{ ...mark, timestamp: 2 }];
        current.lastRead = { ...mark, timestamp: 5 };
        incoming.lastRead = { ...mark, timestamp: 3 };
        incoming.readingMarker = { ...position, timestamp: 10 };
        const result = planRestore(current, incoming, 'merge', false);
        expect(result.notes).toEqual(incoming.notes);
        expect(result.bookmarks).toEqual(incoming.bookmarks);
        expect(result.lastRead).toEqual(current.lastRead);
        expect(result.readingMarker).toEqual(incoming.readingMarker);
        expect(planRestore(current, data(), 'merge', false).notes[0]).toBe(
            current.notes[0],
        );
    });
    it('replaces all personal collections, including empty arrays, but settings only on opt-in', () => {
        const incoming = {
            ...DEFAULT_STORAGE,
            settings: { ...DEFAULT_STORAGE.settings, theme: 'dark' as const },
        };
        expect(planRestore(data(), incoming, 'replace', false)).toEqual({
            ...incoming,
            settings: data().settings,
        });
        expect(
            planRestore(data(), incoming, 'replace', true).settings.theme,
        ).toBe('dark');
    });
    it('keeps a pre-restore snapshot and restores in one authoritative write', () => {
        const original = data();
        localStorage.setItem('kuran-app-data', JSON.stringify(original));
        restorePersonalData({ ...original, notes: [] });
        expect(
            JSON.parse(localStorage.getItem(PRE_RESTORE_BACKUP_KEY)!),
        ).toEqual(getPersonalDataWithNotes(original));
        expect(getPersonalData().notes).toEqual([]);
    });
    it('exports the pre-restore snapshot with its previous language without modifying current data', () => {
        localStorage.setItem('kuran-app-data', JSON.stringify(data()));
        restorePersonalData({ ...data(), notes: [] }, 'de');
        const before = localStorage.getItem('kuran-app-data');
        const previous = parseBackup(createRecoveryBackup('en'));
        expect(previous.language).toBe('de');
        expect(previous.data.notes).toEqual([note]);
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
        expect(previous.data).not.toHaveProperty('backupLanguage');
    });
    it.each([PRE_RESTORE_BACKUP_KEY, 'kuran-app-data'])(
        'preserves all current data if saving %s fails',
        (key) => {
            const original = JSON.stringify(data());
            localStorage.setItem('kuran-app-data', original);
            const realWrite = localStorage.setItem.bind(localStorage);
            vi.spyOn(localStorage, 'setItem').mockImplementation(
                (target, value) => {
                    if (target === key)
                        throw new DOMException('full', 'QuotaExceededError');
                    realWrite(target, value);
                },
            );
            expect(() =>
                restorePersonalData({ ...data(), notes: [] }),
            ).toThrow();
            expect(localStorage.getItem('kuran-app-data')).toBe(original);
        },
    );
});

function getPersonalDataWithNotes(original: StorageSchema) {
    // Storage fills legacy optional mode/edition fields without losing data.
    return {
        ...original,
        lastRead: { ...original.lastRead, mushafEdition: 'diyanet' },
    };
}
