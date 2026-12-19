import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom';
import Reader from './Reader';
import { getQuranDataAsync } from '../data/quran';
import { Surah } from '../types';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { imagePageForAyah } from '../utils/imageMushafPages';

const fixture = vi.hoisted(() => ({ quranData: [] as Surah[], isLoading: false, error: null as Error | null, retry: vi.fn() }));
const normal = vi.hoisted(() => vi.fn());
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => fixture }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('../components/NormalReader', () => ({ NormalReader: () => { normal(); return <p>Normal reader</p>; } }));
vi.mock('../components/SettingsPanel', () => ({ SettingsPanel: () => null }));
vi.mock('../components/ContentPanel', () => ({ ContentPanel: () => null }));
vi.mock('../components/MemorizationPanel', () => ({ MemorizationPanel: () => null }));
vi.mock('../components/MushafImageView', () => ({ MushafImageView: ({ initialPage, followAudioInitially }: { initialPage: number; followAudioInitially: boolean }) =>
    <p data-follow={String(followAudioInitially)}>Image page {initialPage}</p> }));
vi.mock('../components/MushafView', () => ({ MushafView: ({ initialPage, followAudioInitially }: { initialPage: number; followAudioInitially: boolean }) =>
    <p data-follow={String(followAudioInitially)}>Digital page {initialPage}</p> }));
let data: Surah[];
beforeAll(async () => { data = await getQuranDataAsync('tr'); });
beforeEach(() => {
    localStorage.clear(); normal.mockClear(); fixture.retry.mockClear();
    fixture.quranData = data; fixture.error = null; fixture.isLoading = false;
    useSettingsStore.setState(DEFAULT_SETTINGS);
    useReadingStore.setState({ lastRead: { surahId: 2, ayahId: 0, ayahNumber: 100, surahName: data[1].name_turkish, page: 20, readingMode: 'digital' }, readingMarker: null });
});
afterEach(cleanup);
const route = (url: string) => <MemoryRouter initialEntries={[url]}>
    <Link to="/surah/2?ayah=90&page=16&mode=mushaf&edition=diyanet">Other target</Link>
    <Routes><Route path="/surah/:id" element={<Reader />} /></Routes>
</MemoryRouter>;

describe('reader navigation applies resume mode before mounting a tracker', () => {
    it.each([[1, 2], [114, 606]])('opens surah %s at its verified Diyanet image %s without using a corpus page as a filename', async (id, page) => {
        useSettingsStore.setState({ readingMode: 'mushaf', mushafEdition: 'diyanet' });
        render(route(`/surah/${id}`));
        expect(await screen.findByText(`Image page ${page}`)).toBeInTheDocument();
    });
    it('resolves a digital resume ayah into the image edition when the user changes reading mode', async () => {
        useSettingsStore.setState({ readingMode: 'digital', mushafEdition: 'diyanet' });
        render(route('/surah/2'));
        await screen.findByText('Digital page 20');
        act(() => useSettingsStore.getState().setReadingMode('mushaf'));
        const page = imagePageForAyah('diyanet', 2, 100, data);
        expect(page).not.toBe(20);
        expect(await screen.findByText(`Image page ${page}`)).toBeInTheDocument();
    });
    it.each([['mushaf', 'Image'], ['digital', 'Digital']])('opens a fixed %s target instead of automatic progress', async (mode, label) => {
        render(route(`/surah/2?ayah=45&page=7&mode=${mode}&edition=madina`));
        expect(await screen.findByText(`${label} page 7`)).toHaveAttribute('data-follow', 'false');
        expect(normal).not.toHaveBeenCalled();
        expect(useSettingsStore.getState().readingMode).toBe(mode);
        expect(useSettingsStore.getState().mushafEdition).toBe('madina');
        expect(useReadingStore.getState().lastRead?.page).toBe(20);
    });
    it('does not lock later settings changes to the mode in the entry URL', async () => {
        render(route('/surah/2?ayah=45&page=7&mode=mushaf'));
        await screen.findByText('Image page 7');
        act(() => useSettingsStore.getState().setReadingMode('normal'));
        expect(await screen.findByText('Normal reader')).toBeInTheDocument();
    });
    it('captures each same-surah navigation independently', async () => {
        render(route('/surah/2?ayah=45&page=7&mode=mushaf&edition=madina'));
        await screen.findByText('Image page 7');
        fireEvent.click(screen.getByRole('link', { name: 'Other target' }));
        expect(await screen.findByText('Image page 16')).toBeInTheDocument();
        expect(useSettingsStore.getState().mushafEdition).toBe('diyanet');
    });
    it('honors the selected library mode when no explicit mode was requested', async () => {
        useSettingsStore.setState({ readingMode: 'digital' });
        render(route('/surah/2'));
        expect(await screen.findByText('Digital page 20')).toBeInTheDocument();
    });
    it('waits for the corpus on a cold deep link and leaves the fixed marker alone', async () => {
        fixture.isLoading = true; fixture.quranData = [];
        const fixed = { surahId: 114, ayahId: 6236, ayahNumber: 6, surahName: data[113].name_turkish, readingMode: 'normal' as const };
        useReadingStore.setState({ readingMarker: fixed });
        const view = render(route('/surah/2?ayah=46&mode=normal'));
        expect(normal).not.toHaveBeenCalled();
        fixture.isLoading = false; fixture.quranData = data;
        view.rerender(route('/surah/2?ayah=46&mode=normal'));
        expect(await screen.findByText('Normal reader')).toBeInTheDocument();
        expect(useReadingStore.getState().readingMarker).toEqual(fixed);
    });
});
