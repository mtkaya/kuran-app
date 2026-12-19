import { LanguageCode } from '../context/LanguageContext';
import { readingPageLimit } from '../utils/mushafPageBounds';
import {
    Bookmark,
    Note,
    ReadingPosition,
    StorageSchema,
    UserSettings,
} from './types';
import {
    asAutomaticPosition,
    isValidBookmark,
    isValidNote,
    isValidReadingPosition,
    sanitizeSettings,
    PRE_RESTORE_BACKUP_KEY,
} from './storage';

export const MAX_BACKUP_BYTES = 5 * 1024 * 1024;
const LANGUAGES: LanguageCode[] = [
    'tr',
    'en',
    'de',
    'fr',
    'zh',
    'ar',
    'id',
    'ur',
    'bn',
];
// Structural metadata only; counts match the bundled 114-surah corpus.
const VERSE_COUNTS = [
    7, 286, 200, 176, 120, 165, 206, 75, 129, 109, 123, 111, 43, 52, 99, 128,
    111, 110, 98, 135, 112, 78, 118, 64, 77, 227, 93, 88, 69, 60, 34, 30, 73,
    54, 45, 83, 182, 88, 75, 85, 54, 53, 89, 59, 37, 35, 38, 29, 18, 45, 60, 49,
    62, 55, 78, 96, 29, 22, 24, 13, 14, 11, 11, 18, 12, 12, 30, 52, 52, 44, 28,
    28, 20, 56, 40, 31, 50, 40, 46, 42, 29, 19, 36, 25, 22, 17, 19, 26, 30, 20,
    15, 21, 11, 8, 8, 19, 5, 8, 8, 11, 11, 8, 3, 9, 5, 4, 7, 3, 6, 3, 5, 4, 5,
    6,
];

export interface PersonalBackup {
    format: 'kuran-app-backup';
    version: 1;
    createdAt: string;
    language: LanguageCode;
    data: StorageSchema;
}

export class BackupError extends Error {
    constructor(public code: 'invalid' | 'unsupported' | 'tooLarge') {
        super(code);
    }
}

function object(value: unknown): value is Record<string, unknown> {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
}
function finite(value: unknown): value is number {
    return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}
function reference(value: {
    surahId: number;
    ayahNumber: number;
    ayahId: number;
}): boolean {
    if (
        !Number.isInteger(value.surahId) ||
        value.surahId < 1 ||
        value.surahId > 114
    )
        return false;
    if (
        !Number.isInteger(value.ayahNumber) ||
        value.ayahNumber < 1 ||
        value.ayahNumber > VERSE_COUNTS[value.surahId - 1]
    )
        return false;
    const id =
        VERSE_COUNTS.slice(0, value.surahId - 1).reduce(
            (sum, count) => sum + count,
            0,
        ) + value.ayahNumber;
    return value.ayahId === 0 || value.ayahId === id;
}
function position(value: unknown): ReadingPosition | null {
    if (value === null) return null;
    if (!isValidReadingPosition(value) || !reference(value))
        throw new BackupError('invalid');
    if (
        value.page !== undefined &&
        (!Number.isInteger(value.page) || value.page < 1 || value.page > readingPageLimit(value.readingMode, value.mushafEdition))
    )
        throw new BackupError('invalid');
    if (value.timestamp !== undefined && !finite(value.timestamp))
        throw new BackupError('invalid');
    for (const coordinate of [value.markerX, value.markerY]) {
        if (
            coordinate !== undefined &&
            (!finite(coordinate) || coordinate > 100)
        )
            throw new BackupError('invalid');
    }
    if (
        value.readingMode !== undefined &&
        !['normal', 'mushaf', 'digital'].includes(value.readingMode)
    )
        throw new BackupError('invalid');
    if (
        value.mushafEdition !== undefined &&
        !['diyanet', 'madina'].includes(value.mushafEdition)
    )
        throw new BackupError('invalid');
    return {
        surahId: value.surahId,
        ayahId: value.ayahId,
        ayahNumber: value.ayahNumber,
        surahName: value.surahName,
        ...(value.page !== undefined && { page: value.page }),
        ...(value.timestamp !== undefined && { timestamp: value.timestamp }),
        ...(value.markerX !== undefined && { markerX: value.markerX }),
        ...(value.markerY !== undefined && { markerY: value.markerY }),
        ...(value.readingMode !== undefined && {
            readingMode: value.readingMode,
        }),
        ...(value.mushafEdition !== undefined && {
            mushafEdition: value.mushafEdition,
        }),
    };
}

function settings(value: unknown): UserSettings {
    if (!object(value)) throw new BackupError('invalid');
    if ('digitalArabicFont' in value &&
        (typeof value.digitalArabicFont !== 'string' || !value.digitalArabicFont.trim()))
        throw new BackupError('invalid');
    const sanitized = sanitizeSettings(value);
    if (Object.entries(sanitized).some(([key, val]) => value[key] !== val))
        throw new BackupError('invalid');
    if (
        sanitized.arabicFontSize < 20 ||
        sanitized.arabicFontSize > 48 ||
        sanitized.mealFontSize < 14 ||
        sanitized.mealFontSize > 28
    )
        throw new BackupError('invalid');
    return sanitized;
}

export function parseBackup(text: string): PersonalBackup {
    if (new Blob([text]).size > MAX_BACKUP_BYTES)
        throw new BackupError('tooLarge');
    let raw: unknown;
    try {
        raw = JSON.parse(text);
    } catch {
        throw new BackupError('invalid');
    }
    if (!object(raw) || raw.format !== 'kuran-app-backup')
        throw new BackupError('invalid');
    if (raw.version !== 1) throw new BackupError('unsupported');
    if (
        typeof raw.createdAt !== 'string' ||
        !Number.isFinite(Date.parse(raw.createdAt))
    )
        throw new BackupError('invalid');
    if (!LANGUAGES.includes(raw.language as LanguageCode) || !object(raw.data))
        throw new BackupError('invalid');
    const data = raw.data;
    if (data.version !== 3) throw new BackupError('unsupported');
    if (!Array.isArray(data.notes) || !Array.isArray(data.bookmarks))
        throw new BackupError('invalid');
    const notes: Note[] = data.notes.map((note: unknown) => {
        if (
            !isValidNote(note) ||
            note.ayahId === 0 ||
            !reference(note) ||
            !finite(note.createdAt) ||
            !finite(note.updatedAt) ||
            !note.id
        )
            throw new BackupError('invalid');
        return {
            id: note.id,
            surahId: note.surahId,
            ayahId: note.ayahId,
            ayahNumber: note.ayahNumber,
            surahName: note.surahName,
            content: note.content,
            createdAt: note.createdAt,
            updatedAt: note.updatedAt,
        };
    });
    const bookmarks: Bookmark[] = data.bookmarks.map((bookmark: unknown) => {
        if (
            !isValidBookmark(bookmark) ||
            bookmark.ayahId === 0 ||
            !reference(bookmark) ||
            !finite(bookmark.timestamp)
        )
            throw new BackupError('invalid');
        return {
            surahId: bookmark.surahId,
            ayahId: bookmark.ayahId,
            ayahNumber: bookmark.ayahNumber,
            surahName: bookmark.surahName,
            timestamp: bookmark.timestamp,
        };
    });
    if (
        new Set(notes.map((note) => note.id)).size !== notes.length ||
        new Set(bookmarks.map((mark) => `${mark.surahId}:${mark.ayahNumber}`))
            .size !== bookmarks.length
    )
        throw new BackupError('invalid');
    const lastRead = position(data.lastRead);
    const marker = position(data.readingMarker);
    return {
        format: 'kuran-app-backup',
        version: 1,
        createdAt: raw.createdAt,
        language: raw.language as LanguageCode,
        data: {
            version: 3,
            settings: settings(data.settings),
            bookmarks,
            notes,
            lastRead: lastRead ? asAutomaticPosition(lastRead) : null,
            readingMarker: marker ? { ...marker, manual: true } : null,
        },
    };
}

export function createBackup(
    data: StorageSchema,
    language: LanguageCode,
): string {
    const clean = parseBackup(
        JSON.stringify({
            format: 'kuran-app-backup',
            version: 1,
            createdAt: new Date().toISOString(),
            language,
            data,
        }),
    );
    // Serialize the allowlisted fields, not unknown fields from old storage.
    const text = JSON.stringify(clean, null, 2);
    if (new Blob([text]).size > MAX_BACKUP_BYTES)
        throw new BackupError('tooLarge');
    return text;
}

/** Export the recovery slot without applying it over the user's current data. */
export function createRecoveryBackup(language: LanguageCode): string {
    const text = localStorage.getItem(PRE_RESTORE_BACKUP_KEY);
    if (!text) throw new BackupError('invalid');
    let previous: unknown;
    try { previous = JSON.parse(text); } catch { throw new BackupError('invalid'); }
    if (!object(previous)) throw new BackupError('invalid');
    const previousLanguage = LANGUAGES.includes(previous.backupLanguage as LanguageCode)
        ? previous.backupLanguage as LanguageCode : language;
    const checked = parseBackup(JSON.stringify({ format: 'kuran-app-backup', version: 1,
        createdAt: new Date().toISOString(), language: previousLanguage, data: previous }));
    return createBackup(checked.data, checked.language);
}

function newerPosition(
    current: ReadingPosition | null,
    incoming: ReadingPosition | null,
) {
    return !current ||
        (incoming && (incoming.timestamp ?? 0) > (current.timestamp ?? 0))
        ? incoming
        : current;
}

export function planRestore(
    current: StorageSchema,
    incoming: StorageSchema,
    mode: 'merge' | 'replace',
    includeSettings: boolean,
): StorageSchema {
    const notes = new Map(current.notes.map((note) => [note.id, note]));
    const bookmarks = new Map(
        current.bookmarks.map((mark) => [
            `${mark.surahId}:${mark.ayahNumber}`,
            mark,
        ]),
    );
    for (const note of incoming.notes) {
        if (
            !notes.has(note.id) ||
            notes.get(note.id)!.updatedAt < note.updatedAt
        )
            notes.set(note.id, note);
    }
    for (const mark of incoming.bookmarks) {
        const key = `${mark.surahId}:${mark.ayahNumber}`;
        if (
            !bookmarks.has(key) ||
            bookmarks.get(key)!.timestamp < mark.timestamp
        )
            bookmarks.set(key, mark);
    }
    return {
        version: 3,
        settings: includeSettings ? incoming.settings : current.settings,
        notes: mode === 'replace' ? incoming.notes : [...notes.values()],
        bookmarks:
            mode === 'replace' ? incoming.bookmarks : [...bookmarks.values()],
        lastRead:
            mode === 'replace'
                ? incoming.lastRead
                : newerPosition(current.lastRead, incoming.lastRead),
        readingMarker:
            mode === 'replace'
                ? incoming.readingMarker
                : newerPosition(current.readingMarker, incoming.readingMarker),
    };
}
