import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import { PersistenceNotice } from './PersistenceNotice';
import { NotesPanel } from './NotesPanel';
import { BackupDialog } from './BackupDialog';
import { LanguageProvider, LANGUAGES, useLanguage } from '../context/LanguageContext';
import { getPersistenceStrings } from '../i18n/persistence';
import { clearAllData, hasPendingChanges, retryPendingChanges, saveNotes, saveSettings } from '../storage/storage';
import { DEFAULT_STORAGE } from '../storage/types';
import { useNotesStore } from '../store/notesStore';

const exportFile = vi.hoisted(() => vi.fn());
vi.mock('../services/backupFile', () => ({ exportBackupFile: exportFile }));
const KEY = 'kuran-app-data';
const note = { id: 'qa', surahId: 1, ayahId: 1, ayahNumber: 1, surahName: 'Test',
    content: 'Original personal note', createdAt: 1, updatedAt: 2 };
const tr = getPersistenceStrings('tr');
function denyWrites(key = KEY) {
    const setItem = localStorage.setItem.bind(localStorage);
    return vi.spyOn(localStorage, 'setItem').mockImplementation((target, value) => {
        if (target === key) throw new DOMException('full', 'QuotaExceededError');
        setItem(target, value);
    });
}
function mount(children?: ReactNode) {
    return render(<LanguageProvider><PersistenceNotice />{children}</LanguageProvider>);
}
function leavePage() {
    const event = new Event('beforeunload', { cancelable: true });
    window.dispatchEvent(event);
    return event.defaultPrevented;
}
beforeEach(() => {
    clearAllData(); localStorage.clear();
    localStorage.setItem('quran-app-language', 'tr');
    localStorage.setItem(KEY, JSON.stringify({ ...DEFAULT_STORAGE, notes: [note] }));
    useNotesStore.getState().loadNotes();
    vi.spyOn(console, 'error').mockImplementation(() => {});
    exportFile.mockResolvedValue(undefined);
});
afterEach(() => {
    cleanup(); vi.restoreAllMocks(); vi.useRealTimers();
    retryPendingChanges(); clearAllData(); localStorage.clear(); vi.clearAllMocks();
});

describe('honest unsaved changes notice', () => {
    it('does not warn or claim a save on a clean mount, even when writes are unavailable', () => {
        denyWrites('quran-app-language'); mount();
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.queryByRole('status')).toBeNull();
        expect(hasPendingChanges()).toBe(false);
        expect(leavePage()).toBe(false);
    });
    it('shows a persistent warning after editing a note, keeps it after failed retry, then confirms a real save', () => {
        mount(<NotesPanel />);
        const write = denyWrites();
        fireEvent.click(screen.getByRole('button', { name: 'Düzenle' }));
        const textboxes = screen.getAllByRole('textbox');
        fireEvent.change(textboxes[textboxes.length - 1], { target: { value: 'Latest personal edit' } });
        fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
        const warning = screen.getByRole('alert');
        expect(warning).toHaveTextContent(tr.title);
        expect(warning).toHaveTextContent(tr.hint);
        expect(within(warning).queryByRole('button', { name: tr.close })).toBeNull();
        expect(screen.getByText('Latest personal edit')).toBeInTheDocument();
        expect(JSON.parse(localStorage.getItem(KEY)!).notes).toEqual([note]);
        expect(leavePage()).toBe(true);
        fireEvent.click(within(warning).getByRole('button', { name: tr.retry }));
        expect(warning).toHaveTextContent(tr.retryFailed);
        expect(screen.queryByText(tr.saved)).toBeNull();
        write.mockRestore();
        fireEvent.click(within(warning).getByRole('button', { name: tr.retry }));
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent(tr.saved);
        expect(JSON.parse(localStorage.getItem(KEY)!).notes[0].content).toBe('Latest personal edit');
        expect(leavePage()).toBe(false);
    });
    it('keeps the warning across SPA navigation without blocking navigation or losing the edit', () => {
        mount(<MemoryRouter><Link to="/other">Other page</Link><Routes>
            <Route path="/" element={<p>First page</p>} /><Route path="/other" element={<p>Second page</p>} />
        </Routes></MemoryRouter>);
        denyWrites(); act(() => saveNotes([]));
        fireEvent.click(screen.getByRole('link', { name: 'Other page' }));
        expect(screen.getByText('Second page')).toBeInTheDocument();
        expect(screen.getByRole('alert')).toHaveTextContent(tr.title);
        expect(hasPendingChanges()).toBe(true);
    });
    it('shows an already pending failure after mount and cleans up unload/layout listeners on unmount', () => {
        denyWrites(); saveNotes([]);
        const view = mount();
        expect(screen.getByRole('alert')).toHaveTextContent(tr.title);
        expect(leavePage()).toBe(true);
        view.unmount();
        expect(leavePage()).toBe(false);
        expect(document.documentElement.style.getPropertyValue('--persistence-notice-height')).toBe('');
        expect(hasPendingChanges()).toBe(true);
    });
    it('clears the warning when another field write actually flushes all pending edits', () => {
        mount();
        const write = denyWrites(); act(() => saveNotes([])); write.mockRestore();
        act(() => saveSettings(DEFAULT_STORAGE.settings));
        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.getByRole('status')).toHaveTextContent(tr.saved);
        expect(JSON.parse(localStorage.getItem(KEY)!).notes).toEqual([]);
    });
    it('expires the success message, but never expires the unsaved warning', () => {
        vi.useFakeTimers(); mount();
        const write = denyWrites(); act(() => saveNotes([]));
        act(() => vi.advanceTimersByTime(60000));
        expect(screen.getByRole('alert')).toBeInTheDocument();
        write.mockRestore(); fireEvent.click(screen.getByRole('button', { name: tr.retry }));
        expect(screen.getByRole('status')).toHaveTextContent(tr.saved);
        act(() => vi.advanceTimersByTime(6000));
        expect(screen.queryByRole('status')).toBeNull();
    });
    it('keeps retry inside the backup dialog and does not treat file export as device persistence', async () => {
        mount(<BackupDialog onClose={vi.fn()} />);
        const write = denyWrites(); act(() => saveNotes([{ ...note, content: 'Pending edit' }]));
        const dialog = screen.getByRole('dialog');
        expect(within(dialog).getByRole('group', { name: tr.title })).toBeInTheDocument();
        expect(within(dialog).getByRole('button', { name: tr.retry })).toBeInTheDocument();
        fireEvent.click(within(dialog).getByRole('button', { name: 'Dosyaya kaydet' }));
        await screen.findByText('Yedek dosyası hazırlandı');
        expect(exportFile).toHaveBeenCalledOnce();
        expect(JSON.parse(exportFile.mock.calls[0][0]).data.notes[0].content).toBe('Pending edit');
        expect(screen.getByRole('alert')).toHaveTextContent(tr.title);
        expect(hasPendingChanges()).toBe(true);
        expect(leavePage()).toBe(true);
        write.mockRestore();
        fireEvent.click(within(dialog).getByRole('button', { name: tr.retry }));
        expect(hasPendingChanges()).toBe(false);
    });
    it.each(LANGUAGES.map(language => language.code))('provides complete, direction-aware warnings in %s', language => {
        localStorage.setItem('quran-app-language', language);
        mount(); denyWrites(); act(() => saveNotes([]));
        const s = getPersistenceStrings(language), warning = screen.getByRole('alert');
        expect(warning).toHaveAttribute('dir', language === 'ar' || language === 'ur' ? 'rtl' : 'ltr');
        expect(warning).toHaveTextContent(s.title);
        expect(Object.values(s).every(text => text.trim().length > 0)).toBe(true);
        expect(within(warning).getByRole('button', { name: s.retry })).toBeInTheDocument();
    });
    it('keeps an unsaved language on provider remount and retries the selected language', () => {
        function LanguageButton() {
            const { currentLanguage, setLanguage } = useLanguage();
            return <button onClick={() => setLanguage('en')}>Language: {currentLanguage}</button>;
        }
        const write = denyWrites('quran-app-language');
        const first = mount(<LanguageButton />);
        fireEvent.click(screen.getByRole('button', { name: 'Language: tr' }));
        expect(screen.getByRole('alert')).toHaveTextContent(getPersistenceStrings('en').title);
        expect(localStorage.getItem('quran-app-language')).toBe('tr');
        first.unmount(); mount(<LanguageButton />);
        expect(screen.getByRole('button', { name: 'Language: en' })).toBeInTheDocument();
        write.mockRestore();
        fireEvent.click(screen.getByRole('button', { name: getPersistenceStrings('en').retry }));
        expect(localStorage.getItem('quran-app-language')).toBe('en');
        expect(screen.queryByRole('alert')).toBeNull();
    });
});
