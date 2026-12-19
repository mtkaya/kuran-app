import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Notes } from './Notes';
import { useNotesStore } from '../store/notesStore';
import { getUIStrings } from '../i18n/strings';
import { getAppUiStrings } from '../i18n/appUi';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { clearAllData, getNotes, saveNotes } from '../storage/storage';
import type { LanguageCode } from '../context/LanguageContext';

const locale = vi.hoisted(() => ({ language: 'en' as LanguageCode }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: locale.language }) }));
vi.mock('../components/PersistenceNotice', () => ({ PersistenceNotice: () => null }));
const note = { id: 'synthetic-note', surahId: 2, ayahId: 52, ayahNumber: 45, surahName: 'Bakara', content: 'My existing personal note — korunacak', createdAt: 1, updatedAt: 2 };
beforeEach(() => {
    clearAllData(); localStorage.clear(); locale.language = 'en';
    saveNotes([note]); useNotesStore.getState().loadNotes();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); clearAllData(); });
const view = () => <MemoryRouter><Notes /></MemoryRouter>;

describe('localized personal notes preserve existing content', () => {
    it.each(['tr', 'en', 'de', 'fr', 'zh', 'ar', 'id', 'ur', 'bn'] as LanguageCode[])('localizes labels and search in %s without rewriting notes', language => {
        locale.language = language; const ui = getUIStrings(language);
        const before = localStorage.getItem('kuran-app-data');
        render(view());
        expect(screen.getByRole('heading', { level: 1, name: ui.myNotes })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: getAppUiStrings(language).back })).toBeInTheDocument();
        fireEvent.change(screen.getByRole('textbox', { name: ui.searchNotes }), { target: { value: 'no-match-9876' } });
        expect(screen.getByText(ui.noSearchResults)).toBeInTheDocument();
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
        expect(getNotes()).toEqual([note]);
    });
    it('keeps an unsaved edit when the interface language changes, and cancel preserves the saved note', () => {
        const result = render(view());
        fireEvent.click(screen.getByRole('button', { name: getUIStrings('en').editNote }));
        fireEvent.change(screen.getByRole('textbox', { name: getUIStrings('en').editNote }), { target: { value: 'Unsaved draft' } });
        locale.language = 'ar'; result.rerender(view());
        expect(screen.getByRole('textbox', { name: getUIStrings('ar').editNote })).toHaveValue('Unsaved draft');
        fireEvent.click(screen.getByRole('button', { name: getReadingCenterStrings('ar').cancel }));
        expect(getNotes()).toEqual([note]);
        expect(screen.getByText(note.content)).toBeInTheDocument();
    });
    it('uses a localized deletion confirmation and cancellation leaves the note intact', () => {
        const confirm = vi.spyOn(window, 'confirm').mockReturnValue(false);
        render(view()); fireEvent.click(screen.getByRole('button', { name: getUIStrings('en').deleteNote }));
        expect(confirm).toHaveBeenCalledWith(getAppUiStrings('en').confirmDeleteNote);
        expect(getNotes()).toEqual([note]);
    });
});
