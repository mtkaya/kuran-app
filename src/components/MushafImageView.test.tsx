import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MushafImageView } from './MushafImageView';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';

const fixtures = vi.hoisted(() => ({ quranData: [{ id: 1, name_turkish: 'Fixture' }, { id: 2, name_turkish: 'Fixture 2' }] }));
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
        localStorage.clear();
        useReadingStore.setState({ lastRead: null, readingMarker: null });
    });

    it('keeps a requested marker page even if audio is already playing elsewhere', () => {
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={7} followAudioInitially={false} /></MemoryRouter>);
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 7'));
        expect(screen.getByRole('button', { name: 'Okunan ayeti takip et' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('places a fixed marker immediately and keeps it while automatic page tracking advances', () => {
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={1} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Buraya sabit işaret koy' }));
        const fixed = useReadingStore.getState().readingMarker;
        expect(fixed).toMatchObject({ page: 1, readingMode: 'mushaf', manual: true });
        expect(screen.getByText('Sabit işaretin')).toBeInTheDocument();
        fireEvent.click(screen.getByText('Jump to page 3'));
        expect(useReadingStore.getState().lastRead?.page).toBe(3);
        expect(useReadingStore.getState().readingMarker).toEqual(fixed);
        expect(screen.queryByText('Sabit işaretin')).toBeNull();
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
        fireEvent.click(screen.getByRole('button', { name: 'Okunan ayeti takip et' }));
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 1'));
    });
});
