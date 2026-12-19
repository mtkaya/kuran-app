import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MushafTextView } from './MushafTextView';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { fetchMushafPage } from '../data/mushafPageData';
import corpus from '../data/ar.json';

const fixtures = vi.hoisted(() => ({ quranData: [{ id: 1, name_turkish: 'Fixture' }, { id: 2, name_turkish: 'Fixture 2' }] }));
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => fixtures }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('../data/mushafPageData', () => ({
    fetchMushafPage: vi.fn().mockResolvedValue({ pageNumber: 1, lines: [] }),
    preloadAdjacentPages: vi.fn(),
}));

describe('text Mushaf navigation', () => {
    beforeEach(() => {
        useAudioStore.setState({ currentSurahId: null, currentAyahNumber: null, isPlaying: false });
        localStorage.clear();
        useReadingStore.setState({ lastRead: null, readingMarker: null });
        useSettingsStore.setState({ ...DEFAULT_SETTINGS, digitalArabicFont: undefined });
    });

    it('uses the bundled digital font while keeping the original text and RTL line unchanged', async () => {
        const ayahs = corpus.data.surahs[1].ayahs.slice(44, 46);
        vi.mocked(fetchMushafPage).mockResolvedValueOnce({ pageNumber: ayahs[0].page, lines: ayahs.map((ayah, index) => ({
            lineNumber: index + 1, words: [{ id: ayah.number, text: ayah.text, lineNumber: index + 1,
                pageNumber: ayah.page, isEndMarker: false, verseKey: `2:${ayah.numberInSurah}` }],
        })) });
        const { container } = render(<MushafTextView initialPage={ayahs[0].page} />);
        await screen.findByText(ayahs[0].text);
        const lines = [...container.querySelectorAll<HTMLElement>('.mushaf-line')];
        expect(lines.map(line => line.textContent)).toEqual(ayahs.map(ayah => ayah.text));
        for (const line of lines) {
            expect(line.style.fontFamily).toContain('Scheherazade New');
            expect(line.style.fontFamily).toContain('Amiri Quran');
            expect(line).toHaveAttribute('dir', 'rtl');
        }
    });

    it('moves automatic progress while leaving the pinned digital page untouched', async () => {
        render(<MushafTextView initialPage={1} />);
        await screen.findByText('/ 604');
        fireEvent.click(screen.getByRole('button', { name: 'Buraya sabit işaret koy' }));
        const fixed = useReadingStore.getState().readingMarker;
        expect(fixed).toMatchObject({ page: 1, readingMode: 'digital', manual: true });
        fireEvent.click(screen.getByRole('button', { name: 'Sonraki sayfa' }));
        await screen.findByText('/ 604');
        expect(useReadingStore.getState().lastRead?.page).toBe(2);
        expect(useReadingStore.getState().readingMarker).toEqual(fixed);
    });
    afterEach(cleanup);

    it('suspends following for manual turns but not initial or programmatic page changes', async () => {
        const onManualPageChange = vi.fn();
        const { rerender } = render(<MushafTextView initialPage={1} onManualPageChange={onManualPageChange} />);
        await screen.findByText('/ 604');
        expect(onManualPageChange).not.toHaveBeenCalled();
        fireEvent.click(screen.getByRole('button', { name: 'Sonraki sayfa' }));
        expect(onManualPageChange).toHaveBeenCalledTimes(1);
        rerender(<MushafTextView initialPage={5} onManualPageChange={onManualPageChange} />);
        expect(onManualPageChange).toHaveBeenCalledTimes(1);
    });
});
