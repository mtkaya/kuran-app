import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MushafTextView } from './MushafTextView';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';

const fixtures = vi.hoisted(() => ({ quranData: [] }));
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => fixtures }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('../data/mushafPageData', () => ({
    fetchMushafPage: vi.fn().mockResolvedValue({ pageNumber: 1, lines: [] }),
    preloadAdjacentPages: vi.fn(),
}));

describe('text Mushaf navigation', () => {
    beforeEach(() => {
        useAudioStore.setState({ currentSurahId: null, currentAyahNumber: null, isPlaying: false });
        useReadingStore.setState({ lastRead: null });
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
