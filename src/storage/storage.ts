// Storage Layer with Versioning
import { StorageSchema, DEFAULT_STORAGE, DEFAULT_SETTINGS, Bookmark, Note, ReadingPosition, UserSettings } from './types';

const STORAGE_KEY = 'kuran-app-data';
const NOTES_STORAGE_KEY = 'kuran-app-notes';
export const NOTES_CORRUPT_BACKUP_KEY = 'kuran-app-notes-corrupt';
export const PRE_RESTORE_BACKUP_KEY = 'kuran-app-before-restore';
// One-slot backup of an unreadable payload, kept so recovery can never
// destroy user data beyond retrieval
export const CORRUPT_BACKUP_KEY = 'kuran-app-data-corrupt';

type PersonalPatch = Partial<Omit<StorageSchema, 'version'>>;
type ReadOptions = { strictRead?: boolean; strictData?: boolean };
// Optimistic store edits must remain part of the current personal data when
// persistence fails. A later successful write retries all pending fields.
let pendingChanges: PersonalPatch = {};
let pendingLanguage: string | null = null;
const persistenceListeners = new Set<() => void>();

export function hasPendingChanges(): boolean {
    return Object.keys(pendingChanges).length > 0 || pendingLanguage !== null;
}

export function subscribeToPersistence(listener: () => void): () => void {
    persistenceListeners.add(listener);
    return () => { persistenceListeners.delete(listener); };
}

function notifyPersistence(): void {
    persistenceListeners.forEach(listener => listener());
}

function unreadableData(): Error {
    return new Error('Current personal data could not be read safely');
}

// Validation helper functions
export function isValidBookmark(obj: unknown): obj is Bookmark {
    if (!obj || typeof obj !== 'object') return false;
    const b = obj as Record<string, unknown>;
    return (
        typeof b.surahId === 'number' &&
        typeof b.ayahId === 'number' &&
        typeof b.surahName === 'string' &&
        typeof b.ayahNumber === 'number' &&
        typeof b.timestamp === 'number'
    );
}

export function isValidNote(obj: unknown): obj is Note {
    if (!obj || typeof obj !== 'object') return false;
    const n = obj as Record<string, unknown>;
    return (
        typeof n.id === 'string' &&
        typeof n.surahId === 'number' &&
        typeof n.ayahId === 'number' &&
        typeof n.ayahNumber === 'number' &&
        typeof n.surahName === 'string' &&
        typeof n.content === 'string' &&
        typeof n.createdAt === 'number' &&
        typeof n.updatedAt === 'number'
    );
}

export function isValidReadingPosition(obj: unknown): obj is ReadingPosition {
    if (!obj || typeof obj !== 'object') return false;
    const p = obj as Record<string, unknown>;
    return (
        typeof p.surahId === 'number' &&
        typeof p.ayahId === 'number' &&
        typeof p.ayahNumber === 'number' &&
        typeof p.surahName === 'string'
    );
}

const READING_MODES: ReadonlyArray<UserSettings['readingMode']> = ['normal', 'mushaf', 'digital'];

// Field-by-field settings recovery: every valid field survives, everything
// else falls back to its default. Also migrates the legacy v1 `mushafMode`
// flag to the v2 `readingMode` enum.
export function sanitizeSettings(obj: unknown): UserSettings {
    const s = (obj && typeof obj === 'object' ? obj : {}) as Record<string, unknown>;
    const legacyDigital = s.mushafMode === true;
    return {
        theme: s.theme === 'light' || s.theme === 'dark' || s.theme === 'system' ? s.theme : DEFAULT_SETTINGS.theme,
        arabicFontSize: typeof s.arabicFontSize === 'number' && Number.isFinite(s.arabicFontSize) ? s.arabicFontSize : DEFAULT_SETTINGS.arabicFontSize,
        mealFontSize: typeof s.mealFontSize === 'number' && Number.isFinite(s.mealFontSize) ? s.mealFontSize : DEFAULT_SETTINGS.mealFontSize,
        showTransliteration: typeof s.showTransliteration === 'boolean' ? s.showTransliteration : DEFAULT_SETTINGS.showTransliteration,
        showTajweed: typeof s.showTajweed === 'boolean' ? s.showTajweed : DEFAULT_SETTINGS.showTajweed,
        memorizationMode: typeof s.memorizationMode === 'boolean' ? s.memorizationMode : DEFAULT_SETTINGS.memorizationMode,
        readingMode: READING_MODES.includes(s.readingMode as UserSettings['readingMode'])
            ? (s.readingMode as UserSettings['readingMode'])
            : legacyDigital ? 'digital' : DEFAULT_SETTINGS.readingMode,
        arabicFont: typeof s.arabicFont === 'string' ? s.arabicFont : DEFAULT_SETTINGS.arabicFont,
        ...(typeof s.digitalArabicFont === 'string' && s.digitalArabicFont.trim()
            ? { digitalArabicFont: s.digitalArabicFont } : {}),
        mushafEdition: typeof s.mushafEdition === 'string' ? s.mushafEdition : DEFAULT_SETTINGS.mushafEdition,
        hasSeenTutorial: typeof s.hasSeenTutorial === 'boolean' ? s.hasSeenTutorial : DEFAULT_SETTINGS.hasSeenTutorial,
    };
}

function freshDefaults(): StorageSchema {
    return {
        version: DEFAULT_STORAGE.version,
        settings: { ...DEFAULT_SETTINGS },
        bookmarks: [],
        notes: [],
        lastRead: null,
        readingMarker: null,
    };
}

function backupCorruptPayload(raw: string, key = CORRUPT_BACKUP_KEY): void {
    try {
        if (!localStorage.getItem(key)) {
            localStorage.setItem(key, raw);
        }
    } catch {
        // Quota exceeded — nothing else we can do
    }
}

// Recover the old notes key without changing it; v3 writes are canonical.
function getLegacyNotes(options: ReadOptions = {}): Note[] {
    let raw: string | null;
    try {
        raw = localStorage.getItem(NOTES_STORAGE_KEY);
    } catch {
        if (options.strictRead) throw unreadableData();
        return [];
    }
    if (raw === null) return [];

    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        if (options.strictData) throw unreadableData();
        backupCorruptPayload(raw, NOTES_CORRUPT_BACKUP_KEY);
        return [];
    }
    if (!Array.isArray(parsed)) {
        if (options.strictData) throw unreadableData();
        backupCorruptPayload(raw, NOTES_CORRUPT_BACKUP_KEY);
        return [];
    }
    const notes = parsed.filter(isValidNote);
    if (notes.length !== parsed.length) {
        if (options.strictData) throw unreadableData();
        backupCorruptPayload(raw, NOTES_CORRUPT_BACKUP_KEY);
    }
    return notes;
}

export function saveNotes(notes: Note[]): void {
    savePersonalPatch({ notes });
}

export function getNotes(): Note[] {
    return getPersonalData().notes;
}

// Load data from localStorage. Recovery is per-field: one corrupt bookmark
// must never wipe settings, notes, or the reading position, and a later
// write must never persist that loss.
function loadStorage(options: ReadOptions = {}): StorageSchema {
    let raw: string | null = null;
    try {
        raw = localStorage.getItem(STORAGE_KEY);
    } catch {
        if (options.strictRead) throw unreadableData();
        return freshDefaults();
    }
    if (raw === null) return { ...freshDefaults(), notes: getLegacyNotes(options) };

    let parsed: unknown;
    try {
        parsed = JSON.parse(raw);
    } catch {
        if (options.strictData) throw unreadableData();
        backupCorruptPayload(raw);
        return { ...freshDefaults(), notes: getLegacyNotes(options) };
    }
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        if (options.strictData) throw unreadableData();
        backupCorruptPayload(raw);
        return { ...freshDefaults(), notes: getLegacyNotes(options) };
    }

    const data = parsed as Record<string, unknown>;
    if (options.strictData && (
        (data.version !== undefined && ![1, 2, 3].includes(data.version as number)) ||
        !data.settings || typeof data.settings !== 'object' || Array.isArray(data.settings) ||
        !Array.isArray(data.bookmarks) ||
        (data.notes !== undefined && !Array.isArray(data.notes)) ||
        (data.version === 3 && !Array.isArray(data.notes)) ||
        (data.lastRead != null && !isValidReadingPosition(data.lastRead)) ||
        (data.readingMarker != null && !isValidReadingPosition(data.readingMarker))
    )) throw unreadableData();
    if (data.version === 3 && !Array.isArray(data.notes)) {
        backupCorruptPayload(raw);
    }
    const bookmarks = Array.isArray(data.bookmarks) ? data.bookmarks.filter(isValidBookmark) : [];
    const embeddedNotes = Array.isArray(data.notes) ? data.notes.filter(isValidNote) : [];
    // v1/v2 saved notes separately. The original key remains untouched for
    // recovery; once v3 is persisted its notes array is authoritative.
    const notes = data.version === 3
        ? embeddedNotes
        : mergeNotes(embeddedNotes, getLegacyNotes(options));

    const droppedEntries =
        (Array.isArray(data.bookmarks) ? data.bookmarks.length - bookmarks.length : 0) +
        (Array.isArray(data.notes) ? data.notes.length - embeddedNotes.length : 0);
    if (droppedEntries > 0) {
        if (options.strictData) throw unreadableData();
        backupCorruptPayload(raw);
    }

    const position = isValidReadingPosition(data.lastRead) ? data.lastRead : null;
    const settings = sanitizeSettings(data.settings);
    const withMode = (value: ReadingPosition) => ({ ...value,
        readingMode: value.readingMode ?? (value.page === undefined ? 'normal' as const
            : value.markerX !== undefined || value.markerY !== undefined || settings.readingMode === 'normal' ? 'mushaf' as const : settings.readingMode),
        mushafEdition: value.mushafEdition ?? settings.mushafEdition,
    });
    const legacyMarker = data.version !== 3 && position &&
        (position.manual === true || position.markerX !== undefined || position.markerY !== undefined)
        ? position : null;
    return {
        version: DEFAULT_STORAGE.version,
        settings,
        bookmarks,
        notes,
        lastRead: position ? asAutomaticPosition(withMode(position)) : null,
        readingMarker: isValidReadingPosition(data.readingMarker)
            ? { ...withMode(data.readingMarker), manual: true } : legacyMarker ? { ...withMode(legacyMarker), manual: true } : null,
    };
}

function mergeNotes(first: Note[], second: Note[]): Note[] {
    const notes = new Map(first.map(note => [note.id, note]));
    for (const note of second) {
        const previous = notes.get(note.id);
        if (!previous || note.updatedAt > previous.updatedAt) notes.set(note.id, note);
    }
    return [...notes.values()];
}

export function asAutomaticPosition(position: ReadingPosition): ReadingPosition {
    const { manual: _manual, markerX: _x, markerY: _y, ...automatic } = position;
    return automatic;
}

export function getPersonalData(): StorageSchema {
    return { ...loadStorage(), ...pendingChanges };
}

// Export and restore must distinguish missing data from an inaccessible or
// malformed record. Never report a recovered/empty fallback as a full backup.
export function getPersonalDataSnapshot(): StorageSchema {
    return { ...loadStorage({ strictRead: true, strictData: true }), ...pendingChanges };
}

// Restores are a single authoritative write. If either the recovery snapshot
// or the new state cannot be saved, throw so the UI cannot claim success.
export function restorePersonalData(data: StorageSchema, previousLanguage?: string): void {
    const previous = getPersonalDataSnapshot();
    localStorage.setItem(PRE_RESTORE_BACKUP_KEY, JSON.stringify({ ...previous,
        ...(previousLanguage ? { backupLanguage: previousLanguage } : {}),
    }));
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    pendingChanges = {};
    notifyPersistence();
}

// A read error must not turn a normal field write into an overwrite with
// defaults. Retain failed edits, including deletions, until they persist.
function savePersonalPatch(patch: PersonalPatch): void {
    pendingChanges = { ...pendingChanges, ...patch };
    persistPendingChanges(false);
}

// Each key is cleared only after its own successful write. A partial retry
// must never clear the warning or forget the still-unsaved key.
export function retryPendingChanges(): boolean {
    return persistPendingChanges(true);
}

function persistPendingChanges(strictData: boolean): boolean {
    if (Object.keys(pendingChanges).length > 0) {
        try {
            const data = { ...loadStorage({ strictRead: true, strictData }), ...pendingChanges };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
            pendingChanges = {};
        } catch (e) {
            console.error('Failed to save storage:', e);
        }
    }
    flushPendingLanguage();
    notifyPersistence();
    return !hasPendingChanges();
}

function flushPendingLanguage(): void {
    if (pendingLanguage !== null) {
        try {
            localStorage.setItem('quran-app-language', pendingLanguage);
            pendingLanguage = null;
        } catch (e) {
            console.error('Failed to save language:', e);
        }
    }
}

export function saveLanguage(language: string): void {
    try {
        if (localStorage.getItem('quran-app-language') === language) {
            pendingLanguage = null;
            notifyPersistence();
            return;
        }
    } catch { /* A successful write can still persist a currently unreadable key. */ }
    pendingLanguage = language;
    flushPendingLanguage();
    notifyPersistence();
}

export function getLanguagePreference(): string | null {
    return pendingLanguage ?? localStorage.getItem('quran-app-language');
}

// Settings
export function getSettings(): UserSettings {
    return getPersonalData().settings;
}

export function saveSettings(settings: UserSettings): void {
    savePersonalPatch({ settings });
}

// Bookmarks
export function getBookmarks(): Bookmark[] {
    return getPersonalData().bookmarks;
}

export function saveBookmarks(bookmarks: Bookmark[]): void {
    savePersonalPatch({ bookmarks });
}

// Last Read Position
export function getLastRead(): ReadingPosition | null {
    return getPersonalData().lastRead;
}

export function saveLastRead(position: ReadingPosition | null): void {
    savePersonalPatch({ lastRead: position ? asAutomaticPosition(position) : null });
}

export function getReadingMarker(): ReadingPosition | null {
    return getPersonalData().readingMarker;
}

export function saveReadingMarker(position: ReadingPosition | null): void {
    savePersonalPatch({ readingMarker: position ? { ...position, manual: true } : null });
}

// Clear all data
export function clearAllData(): void {
    localStorage.removeItem(STORAGE_KEY);
    localStorage.removeItem(NOTES_STORAGE_KEY);
    pendingChanges = {};
    notifyPersistence();
}
