import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MushafImageView } from './MushafImageView';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';

const fixtures = vi.hoisted(() => ({ quranData: [] }));
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => fixtures }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('../hooks/useOrientation', () => ({ useOrientation: () => ({ isLandscape: false }) }));
vi.mock('./MushafNavigator', () => ({
    MushafNavigator: ({ onPageChange }: { onPageChange: (page: number) => void }) =>
        <button onClick={() => onPageChange(3)}>Jump to page 3</button>,
}));

describe('image Mushaf audio following', () => {
    beforeEach(() => {
        useAudioStore.setState({ currentSurahId: 1, currentAyahNumber: 1, isPlaying: true });
        useReadingStore.setState({ lastRead: null });
    });
    afterEach(cleanup);

    it('leaves manual navigator jumps alone across pause/resume, then follows on request', () => {
        render(<MemoryRouter><MushafImageView surahId={1} /></MemoryRouter>);
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 1'));
        fireEvent.click(screen.getByText('Jump to page 3'));
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 3'));
        act(() => useAudioStore.setState({ isPlaying: false }));
        act(() => useAudioStore.setState({ isPlaying: true }));
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 3'));
        // The navigator hides the controls, just as in the application. A tap
        // on the image brings the follow control back.
        fireEvent.click(screen.getByRole('img'));
        fireEvent.click(screen.getByRole('button', { name: 'Sesi takip et' }));
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 1'));
    });
});
