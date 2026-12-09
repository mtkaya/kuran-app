import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ReadingCenter } from './ReadingCenter';
import { LanguageProvider } from '../context/LanguageContext';
import { useReadingStore } from '../store/readingStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { useNotesStore } from '../store/notesStore';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { Surah } from '../types';
import { clearAllData, retryPendingChanges } from '../storage/storage';
const surahs: Surah[] = [
    { id: 1, name_turkish: 'İlk', name_arabic: '', verse_count: 7, ayahs: [] },
    {
        id: 114,
        name_turkish: 'Son',
        name_arabic: '',
        verse_count: 6,
        ayahs: [],
    },
];
const auto = {
    surahId: 114,
    ayahId: 6236,
    ayahNumber: 6,
    surahName: 'Son',
    readingMode: 'normal' as const,
};
const marker = {
    surahId: 1,
    ayahId: 0,
    ayahNumber: 1,
    surahName: 'İlk',
    page: 1,
    readingMode: 'mushaf' as const,
    mushafEdition: 'diyanet',
};
function mount() {
    return render(
        <MemoryRouter>
            <LanguageProvider>
                <ReadingCenter surahs={surahs} onOpenSettings={vi.fn()} />
            </LanguageProvider>
        </MemoryRouter>,
    );
}
describe('navy personal reading center', () => {
    beforeEach(() => {
        clearAllData();
        localStorage.clear();
        localStorage.setItem('quran-app-language', 'tr');
        useReadingStore.setState({ lastRead: null, readingMarker: null });
        useBookmarkStore.setState({ bookmarks: [] });
        useNotesStore.setState({ notes: [] });
        useSettingsStore.setState(DEFAULT_SETTINGS);
    });
    afterEach(() => { cleanup(); vi.restoreAllMocks(); retryPendingChanges(); clearAllData(); });
    it('does not label an unsaved automatic position as saved', () => {
        useReadingStore.setState({ lastRead: auto });
        mount();
        expect(screen.getByText('Otomatik kaydedildi')).toBeInTheDocument();
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const write = vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
        act(() => useReadingStore.getState().setLastRead({ ...auto, ayahNumber: 5, ayahId: 6235 }));
        expect(screen.queryByText('Otomatik kaydedildi')).toBeNull();
        write.mockRestore(); act(() => { retryPendingChanges(); });
        expect(screen.getByText('Otomatik kaydedildi')).toBeInTheDocument();
    });
    it('shows honest empty states rather than invented progress', () => {
        mount();
        expect(
            screen.getByRole('heading', { name: 'Okuma merkezim' }),
        ).toBeInTheDocument();
        expect(
            screen.getByRole('link', { name: 'Okumaya başla' }),
        ).toHaveAttribute('href', '/surah/1');
        expect(screen.getByText(/Okuma ekranındaki bayrak/)).toBeInTheDocument();
    });
    it('provides different exact targets for automatic resume and a fixed marker', () => {
        useReadingStore.setState({ lastRead: auto, readingMarker: marker });
        mount();
        expect(
            screen.getByRole('link', { name: 'Okumaya devam et' }),
        ).toHaveAttribute('href', '/surah/114?ayah=6&mode=normal');
        expect(
            screen.getByRole('link', { name: 'İşarete git' }),
        ).toHaveAttribute(
            'href',
            '/surah/1?ayah=1&page=1&mode=mushaf&edition=diyanet',
        );
        act(() =>
            useReadingStore
                .getState()
                .setLastRead({ ...auto, ayahNumber: 5, ayahId: 6235 }),
        );
        expect(
            screen.getByRole('link', { name: 'İşarete git' }),
        ).toHaveAttribute(
            'href',
            '/surah/1?ayah=1&page=1&mode=mushaf&edition=diyanet',
        );
        fireEvent.click(screen.getByRole('button', { name: 'Sabit işareti kaldır' }));
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(5);
        expect(useReadingStore.getState().readingMarker).toBeNull();
    });
    it('normalizes Turkish surah search and shows empty results', () => {
        mount();
        fireEvent.change(screen.getByRole('textbox'), {
            target: { value: 'ILK' },
        });
        expect(screen.getByText('İlk')).toBeInTheDocument();
        expect(screen.queryByText('Son')).toBeNull();
        fireEvent.change(screen.getByRole('textbox'), {
            target: { value: 'no such surah' },
        });
        expect(screen.getByRole('status')).toBeInTheDocument();
    });
    it('opens the backup dialog and uses RTL for Arabic', async () => {
        localStorage.setItem('quran-app-language', 'ar');
        const { container } = mount();
        expect(container.querySelector('.reading-center')).toHaveAttribute(
            'dir',
            'rtl',
        );
        fireEvent.click(screen.getByRole('button', { name: /نسخة احتياطية/ }));
        expect(await screen.findByRole('dialog')).toHaveAttribute('dir', 'rtl');
    });
});
