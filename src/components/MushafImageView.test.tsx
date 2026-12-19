import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MushafImageView } from './MushafImageView';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import type { Surah } from '../types';

const fixtures = vi.hoisted(() => ({ quranData: [] as Surah[], isLoading: false, error: null as string | null, isLandscape: false }));
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => fixtures }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('../hooks/useOrientation', () => ({ useOrientation: () => ({ isLandscape: fixtures.isLandscape }) }));
vi.mock('./MushafNavigator', () => ({
    MushafNavigator: ({ onPageChange }: { onPageChange: (page: number) => void }) =>
        <button onClick={() => onPageChange(3)}>Jump to page 3</button>,
}));

describe('image Mushaf audio following', () => {
    const originalActions = { play: useAudioStore.getState().play, pause: useAudioStore.getState().pause, resume: useAudioStore.getState().resume };
    beforeEach(() => {
        useSettingsStore.setState({ mushafEdition: 'madina' });
        fixtures.isLoading = false; fixtures.error = null; fixtures.isLandscape = false;
        fixtures.quranData = [
            { id: 1, name_turkish: 'Fixture', name_arabic: '', verse_count: 7, ayahs: [
                { id: 1, surah_id: 1, ayah_number: 1, page: 1, text_arabic: '', text_meal: '' },
            ] },
            { id: 2, name_turkish: 'Fixture 2', name_arabic: '', verse_count: 286, ayahs: [
                { id: 8, surah_id: 2, ayah_number: 1, page: 2, text_arabic: '', text_meal: '' },
                { id: 13, surah_id: 2, ayah_number: 6, page: 3, text_arabic: '', text_meal: '' },
                { id: 14, surah_id: 2, ayah_number: 7, page: 3, text_arabic: '', text_meal: '' },
            ] },
        ];
        useAudioStore.setState({ currentSurahId: 1, currentAyahNumber: 1, currentAyahId: 1, isPlaying: true,
            isLoading: false, audioElement: null, play: vi.fn(), pause: vi.fn(), resume: vi.fn() });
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
    afterEach(() => { cleanup(); useAudioStore.setState(originalActions); });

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

    it('starts the exact first ayah on the current page without enabling following or changing fixed markers', () => {
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Buraya sabit işaret koy' }));
        const marker = useReadingStore.getState().readingMarker;
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().play).toHaveBeenCalledWith(2, 13, 6, 'Fixture 2', 286);
        expect(screen.getByRole('button', { name: 'Okunan ayeti takip et' })).toHaveAttribute('aria-pressed', 'false');
        expect(useReadingStore.getState().readingMarker).toEqual(marker);
    });

    it('pauses active audio even when it is on a different page and page data is unavailable', () => {
        fixtures.quranData = []; fixtures.error = 'fixture unavailable';
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Duraklat' }));
        expect(useAudioStore.getState().pause).toHaveBeenCalledOnce();
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
    });

    it('resumes the paused ayah on the visible page instead of restarting the page', () => {
        const audio = new Audio(); audio.src = 'https://example.invalid/fixture.mp3';
        useAudioStore.setState({ isPlaying: false, currentSurahId: 2, currentAyahId: 14, currentAyahNumber: 7, audioElement: audio });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().resume).toHaveBeenCalledOnce();
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
    });

    it('starts the visible page rather than resuming a paused track elsewhere', () => {
        const audio = new Audio(); audio.src = 'https://example.invalid/fixture.mp3';
        useAudioStore.setState({ isPlaying: false, audioElement: audio });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().play).toHaveBeenCalledWith(2, 13, 6, 'Fixture 2', 286);
        expect(useAudioStore.getState().resume).not.toHaveBeenCalled();
    });

    it('starts from the right-hand page in a tablet two-page spread', () => {
        fixtures.isLandscape = true;
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().play).toHaveBeenCalledWith(2, 8, 1, 'Fixture 2', 286);
    });

    it('can start on the final page without exceeding the corpus bounds', () => {
        fixtures.quranData.push({ id: 114, name_turkish: 'Final fixture', name_arabic: '', verse_count: 6, ayahs: [
            { id: 6231, surah_id: 114, ayah_number: 1, page: 604, text_arabic: '', text_meal: '' },
        ] });
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={114} initialPage={604} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().play).toHaveBeenCalledWith(114, 6231, 1, 'Final fixture', 6);
    });

    it('does not start or pause audio when toggling follow, and follows exact corpus pages only while playing', () => {
        useAudioStore.setState({ isPlaying: false, currentSurahId: 2, currentAyahNumber: 6, currentAyahId: 13 });
        render(<MemoryRouter><MushafImageView surahId={1} initialPage={1} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Okunan ayeti takip et' }));
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
        expect(useAudioStore.getState().pause).not.toHaveBeenCalled();
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 1'));
        act(() => useAudioStore.setState({ isPlaying: true }));
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 3'));
        expect(screen.getByRole('button', { name: 'Duraklat' })).toBeEnabled();
    });

    it.each(['loading', 'error', 'missing', 'buffering'])('disables starting unavailable audio (%s)', state => {
        useAudioStore.setState({ isPlaying: false, isLoading: state === 'buffering' });
        fixtures.isLoading = state === 'loading';
        fixtures.error = state === 'error' ? 'fixture unavailable' : null;
        if (state === 'missing') fixtures.quranData = [];
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} /></MemoryRouter>);
        const button = screen.getByRole('button', { name: 'Ayeti Dinle' });
        expect(button).toBeDisabled();
        fireEvent.click(button);
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
    });

    it('requires explicit surah/ayah selection for Diyanet images instead of guessing from the image index', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false, currentSurahId: null, currentAyahId: null, currentAyahNumber: null });
        render(<MemoryRouter><MushafImageView surahId={2} initialAyah={6} initialPage={4} followAudioInitially={true} /></MemoryRouter>);
        expect(screen.getByRole('button', { name: 'Okunan ayeti takip et' })).toBeDisabled();
        fireEvent.click(screen.getByRole('button', { name: 'Buraya sabit işaret koy' }));
        const marker = useReadingStore.getState().readingMarker;
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog', { name: 'Dinlenecek sure ve ayeti seç' })).toBeInTheDocument();
        expect(screen.getByLabelText('Sure')).toHaveValue('2');
        expect(screen.getByLabelText('Ayet')).toHaveValue('6');
        fireEvent.change(screen.getByLabelText('Ayet'), { target: { value: '7' } });
        fireEvent.click(screen.getByRole('button', { name: 'Dinle' }));
        expect(useAudioStore.getState().play).toHaveBeenCalledWith(2, 14, 7, 'Fixture 2', 286);
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(useReadingStore.getState().readingMarker).toEqual(marker);
        act(() => useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahId: 14, currentAyahNumber: 7 }));
        expect(screen.getByRole('img')).toHaveAttribute('alt', expect.stringContaining('sayfa 4'));
    });

    it('resumes a Diyanet recitation without guessing a new ayah from the current image', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        const audio = new Audio(); audio.src = 'https://example.invalid/fixture.mp3';
        useAudioStore.setState({ isPlaying: false, audioElement: audio });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={4} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().resume).toHaveBeenCalledOnce();
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
    });

    it('can cancel selecting a different surah without starting audio or touching the fixed marker', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={4} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Sure / ayet seç' }));
        fireEvent.change(screen.getByLabelText('Sure'), { target: { value: '2' } });
        expect(screen.getByLabelText('Ayet')).toHaveValue('1');
        fireEvent.click(screen.getByRole('button', { name: 'Kapat' }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
        expect(useAudioStore.getState().resume).not.toHaveBeenCalled();
    });
});
