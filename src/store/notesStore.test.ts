import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useNotesStore } from './notesStore';

const KEY = 'kuran-app-notes';
const BACKUP_KEY = 'kuran-app-notes-corrupt';
const note = {
    id: 'existing-note', surahId: 2, ayahId: 10, ayahNumber: 3,
    surahName: 'Test', content: 'Personal note', createdAt: 100, updatedAt: 200,
};

describe('notes recovery', () => {
    beforeEach(() => {
        localStorage.clear();
        useNotesStore.setState({ notes: [] });
    });
    afterEach(() => vi.restoreAllMocks());

    it('continues reading existing notes from the original storage key', () => {
        localStorage.setItem(KEY, JSON.stringify([note]));
        useNotesStore.getState().loadNotes();
        expect(useNotesStore.getState().getNotesByAyah(10)).toEqual([note]);
        expect(useNotesStore.getState().getNotesBySurah(2)).toEqual([note]);
    });

    it.each(['{broken', 'null', '{}', 'true', '"text"'])('backs up invalid payload %s without crashing readers', raw => {
        localStorage.setItem(KEY, raw);
        useNotesStore.getState().loadNotes();
        expect(useNotesStore.getState().getNotesByAyah(10)).toEqual([]);
        expect(localStorage.getItem(BACKUP_KEY)).toBe(raw);
        expect(localStorage.getItem(KEY)).toBe(raw);
    });

    it('keeps valid notes and the original payload when one entry is corrupt', () => {
        const raw = JSON.stringify([note, null, { ...note, content: 42 }, { ...note, updatedAt: 'yesterday' }]);
        localStorage.setItem(KEY, raw);
        useNotesStore.getState().loadNotes();
        expect(useNotesStore.getState().notes).toEqual([note]);
        expect(localStorage.getItem(BACKUP_KEY)).toBe(raw);

        useNotesStore.getState().addNote(1, 1, 1, 'Test', 'New note');
        const persisted = JSON.parse(localStorage.getItem('kuran-app-data')!).notes;
        expect(persisted).toHaveLength(2);
        expect(persisted[0]).toEqual(note);
        expect(localStorage.getItem(KEY)).toBe(raw);
        expect(localStorage.getItem(BACKUP_KEY)).toBe(raw);
    });

    it('migrates recovered notes without modifying the original and never resurrects deletions', () => {
        localStorage.setItem(KEY, JSON.stringify([note, {}]));
        useNotesStore.getState().loadNotes();
        useNotesStore.getState().updateNote(note.id, 'Edited note');
        expect(JSON.parse(localStorage.getItem('kuran-app-data')!).notes[0].content).toBe('Edited note');
        useNotesStore.getState().deleteNote(note.id);
        expect(JSON.parse(localStorage.getItem('kuran-app-data')!).notes).toEqual([]);
        expect(JSON.parse(localStorage.getItem(KEY)!)).toEqual([note, {}]);
        useNotesStore.getState().loadNotes();
        expect(useNotesStore.getState().notes).toEqual([]);
    });

    it('preserves the existing recovery backup on subsequent reads', () => {
        localStorage.setItem(BACKUP_KEY, 'original backup');
        localStorage.setItem(KEY, '{}');
        useNotesStore.getState().loadNotes();
        expect(localStorage.getItem(BACKUP_KEY)).toBe('original backup');
    });

    it('does not crash if browser storage is unavailable', () => {
        vi.spyOn(localStorage, 'getItem').mockImplementation(() => { throw new Error('unavailable'); });
        useNotesStore.getState().loadNotes();
        expect(useNotesStore.getState().getNotesByAyah(10)).toEqual([]);
    });

    it('keeps surviving notes readable when the backup cannot be written', () => {
        const raw = JSON.stringify([note, null]);
        localStorage.setItem(KEY, raw);
        vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new Error('quota exceeded'); });
        useNotesStore.getState().loadNotes();
        expect(useNotesStore.getState().notes).toEqual([note]);
        expect(localStorage.getItem(KEY)).toBe(raw);
    });
});
