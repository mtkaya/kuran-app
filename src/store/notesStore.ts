import { create } from 'zustand';
import { Note } from '../storage/types';
import { getNotes, saveNotes } from '../storage/storage';

interface NotesState {
    notes: Note[];

    // Actions
    addNote: (surahId: number, ayahId: number, ayahNumber: number, surahName: string, content: string) => void;
    updateNote: (noteId: string, content: string) => void;
    deleteNote: (noteId: string) => void;
    getNotesByAyah: (ayahId: number) => Note[];
    getNotesBySurah: (surahId: number) => Note[];
    loadNotes: () => void;
}

// Generate unique ID using cryptographically secure method
const generateId = (): string => {
    return crypto.randomUUID();
};

export const useNotesStore = create<NotesState>((set, get) => ({
    notes: [],

    addNote: (surahId, ayahId, ayahNumber, surahName, content) => {
        const newNote: Note = {
            id: generateId(),
            surahId,
            ayahId,
            ayahNumber,
            surahName,
            content,
            createdAt: Date.now(),
            updatedAt: Date.now(),
        };

        set((state) => {
            const updatedNotes = [...state.notes, newNote];
            saveNotes(updatedNotes);
            return { notes: updatedNotes };
        });
    },

    updateNote: (noteId, content) => {
        set((state) => {
            const updatedNotes = state.notes.map((note) =>
                note.id === noteId
                    ? { ...note, content, updatedAt: Date.now() }
                    : note
            );
            saveNotes(updatedNotes);
            return { notes: updatedNotes };
        });
    },

    deleteNote: (noteId) => {
        set((state) => {
            const updatedNotes = state.notes.filter((note) => note.id !== noteId);
            saveNotes(updatedNotes);
            return { notes: updatedNotes };
        });
    },

    getNotesByAyah: (ayahId) => {
        return get().notes.filter((note) => note.ayahId === ayahId);
    },

    getNotesBySurah: (surahId) => {
        return get().notes.filter((note) => note.surahId === surahId);
    },

    loadNotes: () => {
        const notes = getNotes();
        set({ notes });
    },
}));

// Initialize notes on app start
if (typeof window !== 'undefined') {
    useNotesStore.getState().loadNotes();
}
