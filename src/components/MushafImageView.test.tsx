import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MushafImageView } from './MushafImageView';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { getUIStrings } from '../i18n/strings';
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

    it('keeps explicit surah/ayah selection separate from verified Diyanet page following', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false, currentSurahId: null, currentAyahId: null, currentAyahNumber: null });
        render(<MemoryRouter><MushafImageView surahId={2} initialAyah={6} initialPage={4} followAudioInitially={true} /></MemoryRouter>);
        expect(screen.getByRole('button', { name: 'Okunan ayeti takip et' })).toBeEnabled();
        fireEvent.click(screen.getByRole('button', { name: 'Buraya sabit işaret koy' }));
        const marker = useReadingStore.getState().readingMarker;
        fireEvent.click(screen.getByRole('button', { name: 'Sure / ayet seç' }));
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
        useAudioStore.setState({ isPlaying: false, audioElement: audio, currentSurahId: 2, currentAyahNumber: 7, currentAyahId: 14 });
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

    it('starts Diyanet file 4 at its verified first ayah, not corpus page 4', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={4} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        expect(useAudioStore.getState().play).toHaveBeenCalledWith(2, 13, 6, 'Fixture 2', 286);
        expect(screen.getByRole('button', { name: 'Okunan ayeti takip et' })).toHaveAttribute('aria-pressed', 'false');
    });

    it('follows Diyanet audio to the verified image file and suspends following after a manual jump', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false, currentSurahId: 2, currentAyahNumber: 6, currentAyahId: 13 });
        render(<MemoryRouter><MushafImageView surahId={1} initialPage={2} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Okunan ayeti takip et' }));
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page-002.webp'));
        act(() => useAudioStore.setState({ isPlaying: true }));
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page-004.webp'));
        fireEvent.click(screen.getByText('Jump to page 3'));
        act(() => useAudioStore.setState({ isPlaying: false }));
        act(() => useAudioStore.setState({ isPlaying: true }));
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page-003.webp'));
    });

    it('turns the Diyanet image at the reviewed 2:16 → 2:17 boundary, not at a Medine page estimate', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahNumber: 16, currentAyahId: 23 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={4} followAudioInitially /></MemoryRouter>);
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page-004.webp'));
        act(() => useAudioStore.setState({ currentAyahNumber: 17, currentAyahId: 24 }));
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page-005.webp'));
    });

    it('keeps loaded spread images visible when Listen starts on the right-hand page of the same spread', () => {
        fixtures.isLandscape = true;
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false, currentSurahId: 2, currentAyahNumber: 6, currentAyahId: 13 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={5} followAudioInitially /></MemoryRouter>);
        for (const image of screen.getAllByRole('img')) fireEvent.load(image);
        expect(screen.getAllByRole('img')).toHaveLength(2);
        for (const image of screen.getAllByRole('img')) expect(image).toHaveStyle({ opacity: '1' });
        fireEvent.click(screen.getByRole('button', { name: 'Ayeti Dinle' }));
        act(() => useAudioStore.setState({ isPlaying: true }));
        expect(useAudioStore.getState().play).toHaveBeenCalledWith(2, 13, 6, 'Fixture 2', 286);
        for (const image of screen.getAllByRole('img')) expect(image).toHaveStyle({ opacity: '1' });
    });

    it('keeps both loaded images visible when audio advances within the same two-page spread', () => {
        fixtures.isLandscape = true;
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahNumber: 16, currentAyahId: 23 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={4} followAudioInitially /></MemoryRouter>);
        for (const image of screen.getAllByRole('img')) fireEvent.load(image);
        act(() => useAudioStore.setState({ currentAyahNumber: 17, currentAyahId: 24 }));
        expect(screen.getAllByRole('img')).toHaveLength(2);
        for (const image of screen.getAllByRole('img')) expect(image).toHaveStyle({ opacity: '1' });
    });

    it('shows follow state explicitly and turns the landscape spread at 2:24 → 2:25', () => {
        fixtures.isLandscape = true;
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahNumber: 24, currentAyahId: 31 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={5} followAudioInitially /></MemoryRouter>);
        expect(screen.getByText('Takip açık')).toBeVisible();
        expect(screen.getByRole('status')).toHaveTextContent('Fixture 2 · Ayet 24');
        const sources = () => screen.getAllByRole('img').map(image => image.getAttribute('src'));
        expect(sources()).toEqual([expect.stringContaining('page-005.webp'), expect.stringContaining('page-004.webp')]);
        act(() => useAudioStore.setState({ currentAyahNumber: 25, currentAyahId: 32 }));
        expect(sources()).toEqual([expect.stringContaining('page-007.webp'), expect.stringContaining('page-006.webp')]);
        for (const image of screen.getAllByRole('img')) fireEvent.load(image);
        for (const image of screen.getAllByRole('img')) expect(image).toHaveStyle({ opacity: '1' });
        expect(screen.getByRole('status')).toHaveTextContent('Fixture 2 · Ayet 25');
    });

    it('reports audio movement while follow is off and catches up only on explicit request', () => {
        fixtures.isLandscape = true;
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahNumber: 24, currentAyahId: 31 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={5} followAudioInitially={false} /></MemoryRouter>);
        expect(screen.getByText('Takip kapalı')).toBeVisible();
        act(() => useAudioStore.setState({ currentAyahNumber: 25, currentAyahId: 32 }));
        expect(screen.getByRole('status')).toHaveTextContent('Fixture 2 · Ayet 25');
        expect(screen.getAllByRole('img')[0]).toHaveAttribute('src', expect.stringContaining('page-005.webp'));
        fireEvent.click(screen.getByRole('button', { name: 'Okunan ayeti takip et' }));
        expect(screen.getByText('Takip açık')).toBeVisible();
        expect(screen.getAllByRole('img')[0]).toHaveAttribute('src', expect.stringContaining('page-007.webp'));
        expect(useAudioStore.getState().play).not.toHaveBeenCalled();
        expect(useAudioStore.getState().pause).not.toHaveBeenCalled();
    });

    it('moves the audio cursor for each ayah within the SAME image, without touching the fixed marker', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahNumber: 25, currentAyahId: 32 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={6} followAudioInitially /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: 'Buraya sabit işaret koy' }));
        const fixed = useReadingStore.getState().readingMarker;
        expect(document.querySelector('[data-audio-marker]')).toBeNull();
        fireEvent.load(screen.getByRole('img'));
        expect(document.querySelector('[data-audio-marker="2:25"]')).toHaveAttribute('data-image-page', '6');
        expect(document.querySelector('[data-audio-marker] ellipse')).toHaveAttribute('cx', '302.5');
        const image = screen.getByRole('img');
        act(() => useAudioStore.setState({ currentAyahNumber: 26, currentAyahId: 33 }));
        expect(screen.getByRole('img')).toBe(image);
        expect(document.querySelector('[data-audio-marker="2:25"]')).toBeNull();
        const cursor = document.querySelector('[data-audio-marker="2:26"]');
        expect(cursor).toHaveClass('pointer-events-none');
        expect(cursor).toHaveAttribute('aria-hidden', 'true');
        expect(cursor?.querySelector('ellipse')).toHaveAttribute('cx', '720.5');
        expect(cursor?.querySelector('ellipse')).toHaveAttribute('cy', '909.5');
        act(() => useAudioStore.setState({ isPlaying: false }));
        expect(document.querySelector('[data-audio-marker="2:26"]')).not.toBeNull();
        expect(useReadingStore.getState().readingMarker).toEqual(fixed);
        fireEvent.click(screen.getByRole('button', { name: 'Okunan ayeti takip et' }));
        expect(document.querySelector('[data-audio-marker]')).toBeNull();
        expect(useReadingStore.getState().readingMarker).toEqual(fixed);
    });

    it('moves the cursor between the two spread images and waits for the new image to be ready', () => {
        fixtures.isLandscape = true;
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahNumber: 24, currentAyahId: 31 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={5} followAudioInitially /></MemoryRouter>);
        for (const image of screen.getAllByRole('img')) fireEvent.load(image);
        expect(document.querySelector('[data-audio-marker]')).toHaveAttribute('data-image-page', '5');
        act(() => useAudioStore.setState({ currentAyahNumber: 25, currentAyahId: 32 }));
        expect(document.querySelector('[data-audio-marker]')).toBeNull();
        for (const image of screen.getAllByRole('img')) fireEvent.load(image);
        expect(document.querySelectorAll('[data-audio-marker]')).toHaveLength(1);
        expect(document.querySelector('[data-audio-marker]')).toHaveAttribute('data-image-page', '6');
    });

    it('hides live geometry during buffering and never applies Diyanet coordinates to Medine', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, isLoading: true, currentSurahId: 2, currentAyahNumber: 25, currentAyahId: 32 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={6} followAudioInitially /></MemoryRouter>);
        fireEvent.load(screen.getByRole('img'));
        expect(document.querySelector('[data-audio-marker]')).toBeNull();
        act(() => useAudioStore.setState({ isLoading: false }));
        expect(document.querySelector('[data-audio-marker]')).not.toBeNull();
        act(() => useSettingsStore.setState({ mushafEdition: 'madina' }));
        for (const image of screen.getAllByRole('img')) fireEvent.load(image);
        expect(document.querySelector('[data-audio-marker]')).toBeNull();
    });

    it.each([false, true])('keeps image and audio geometry in the same zoom transform (landscape=%s)', landscape => {
        fixtures.isLandscape = landscape;
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: true, currentSurahId: 2, currentAyahNumber: 25, currentAyahId: 32 });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={6} followAudioInitially /></MemoryRouter>);
        for (const image of screen.getAllByRole('img')) fireEvent.load(image);
        fireEvent.click(screen.getByRole('button', { name: 'Yakınlaştır' }));
        const marker = document.querySelector('[data-audio-marker]')!;
        let ancestor = marker.parentElement;
        while (ancestor && !ancestor.style.transform) ancestor = ancestor.parentElement;
        expect(ancestor).toHaveStyle({ transform: 'scale(1.5) translate(0px, 0px)' });
        expect(ancestor?.querySelectorAll('img')).toHaveLength(landscape ? 2 : 1);
    });

    it('shows each spread image as it loads rather than hiding a ready page behind the other page', () => {
        fixtures.isLandscape = true;
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        const [left, right] = screen.getAllByRole('img');
        fireEvent.load(left);
        expect(left).toHaveStyle({ opacity: '1' });
        expect(right).toHaveStyle({ opacity: '0' });
        fireEvent.load(right);
        expect(right).toHaveStyle({ opacity: '1' });
    });

    it('remounts an errored image on retry and ignores old request events', () => {
        fixtures.isLandscape = true;
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        const [oldLeft, oldRight] = screen.getAllByRole('img');
        fireEvent.load(oldLeft);
        fireEvent.error(oldRight);
        expect(screen.getByText(getUIStrings('tr').pageLoadError)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: getUIStrings('tr').retry }));
        const images = screen.getAllByRole('img');
        expect(images[0]).not.toBe(oldLeft);
        expect(images[1]).not.toBe(oldRight);
        fireEvent.load(oldRight);
        for (const image of images) expect(image).toHaveStyle({ opacity: '0' });
        for (const image of images) fireEvent.load(image);
        for (const image of images) expect(image).toHaveStyle({ opacity: '1' });
    });

    it('keeps the cached single page visible when rotating into a two-page spread', () => {
        useAudioStore.setState({ isPlaying: false });
        const view = render(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        fireEvent.load(screen.getByRole('img'));
        fixtures.isLandscape = true;
        view.rerender(<MemoryRouter><MushafImageView surahId={2} initialPage={3} followAudioInitially={false} /></MemoryRouter>);
        expect(screen.getAllByRole('img')).toHaveLength(2);
        const cached = screen.getAllByRole('img').find(image => image.getAttribute('src')?.endsWith('page003.png'))!;
        expect(cached).toHaveStyle({ opacity: '1' });
    });

    it('preserves old last-read metadata and fixed-marker bytes when reopening the same saved image', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false });
        const legacy = { surahId: 2, ayahId: 0, ayahNumber: 99, surahName: 'Legacy fixture', page: 4, readingMode: 'mushaf' as const, mushafEdition: 'diyanet', timestamp: 1 };
        const marker = { ...legacy, markerX: 25, markerY: 70, manual: true };
        useReadingStore.setState({ lastRead: legacy, readingMarker: marker });
        localStorage.setItem('kuran-app-data', JSON.stringify({ version: 3,
            settings: { ...DEFAULT_SETTINGS, readingMode: 'mushaf', mushafEdition: 'diyanet' },
            notes: [{ id: 'existing-fixture', surahId: 2, ayahId: 8, ayahNumber: 1, surahName: 'Fixture', content: 'Unchanged local fixture', createdAt: 1, updatedAt: 1 }],
            bookmarks: [{ surahId: 2, ayahId: 8, ayahNumber: 1, surahName: 'Fixture', timestamp: 1 }], lastRead: legacy, readingMarker: marker,
        }));
        const raw = localStorage.getItem('kuran-app-data');
        render(<MemoryRouter><MushafImageView surahId={2} initialPage={4} followAudioInitially={false} /></MemoryRouter>);
        expect(localStorage.getItem('kuran-app-data')).toBe(raw);
        expect(useReadingStore.getState().lastRead).toEqual(legacy);
        expect(useReadingStore.getState().readingMarker).toEqual(marker);
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page-004.webp'));
    });

    it('does not treat the local cover as an ayah or allow a new marker on it', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false });
        render(<MemoryRouter><MushafImageView surahId={1} initialPage={1} followAudioInitially={false} /></MemoryRouter>);
        expect(screen.getByRole('button', { name: 'Ayeti Dinle' })).toBeDisabled();
        expect(screen.getByRole('button', { name: 'Buraya sabit işaret koy' })).toBeDisabled();
        expect(useReadingStore.getState().lastRead).toBeNull();
    });

    it('shows the final Diyanet image only once on a landscape tablet', () => {
        useSettingsStore.setState({ mushafEdition: 'diyanet' });
        useAudioStore.setState({ isPlaying: false });
        fixtures.isLandscape = true;
        render(<MemoryRouter><MushafImageView surahId={114} initialPage={606} followAudioInitially={false} /></MemoryRouter>);
        expect(screen.getAllByRole('img')).toHaveLength(1);
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page-606.webp'));
        act(() => useSettingsStore.setState({ mushafEdition: 'madina' }));
        expect(screen.getAllByRole('img')).toHaveLength(1);
        expect(screen.getByRole('img')).toHaveAttribute('src', expect.stringContaining('page604.png'));
    });
});
