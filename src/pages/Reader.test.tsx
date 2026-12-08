import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import Reader from './Reader';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { Surah } from '../types';
const fixture = vi.hoisted(() => ({
    quranData: [] as Surah[],
    isLoading: true,
    error: null,
}));
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => fixture }));
vi.mock('../context/LanguageContext', () => ({
    useLanguage: () => ({ currentLanguage: 'tr' }),
}));
vi.mock('../components/AyahView', () => ({
    AyahView: ({ ayah }: { ayah: { id: number } }) => (
        <span id={`ayah-${ayah.id}`}>Verse row</span>
    ),
}));
vi.mock('../components/SettingsPanel', () => ({ SettingsPanel: () => null }));
vi.mock('../components/ContentPanel', () => ({ ContentPanel: () => null }));
vi.mock('../components/MemorizationPanel', () => ({
    MemorizationPanel: () => null,
}));
vi.mock('../components/MushafImageView', () => ({
    MushafImageView: ({ initialPage }: { initialPage: number }) => (
        <p>Image page {initialPage}</p>
    ),
}));
vi.mock('../components/MushafView', () => ({
    MushafView: ({ initialPage }: { initialPage: number }) => (
        <p>Digital page {initialPage}</p>
    ),
}));
const surah: Surah = {
    id: 2,
    name_turkish: 'Test',
    name_arabic: '',
    verse_count: 3,
    ayahs: [1, 2, 3].map((n) => ({
        id: 7 + n,
        surah_id: 2,
        ayah_number: n,
        text_arabic: '',
        text_meal: '',
    })),
};
describe('reader cold-load resume', () => {
    const scroll = vi.fn();
    beforeEach(() => {
        localStorage.clear();
        fixture.quranData = [];
        fixture.isLoading = true;
        useSettingsStore.setState(DEFAULT_SETTINGS);
        useReadingStore.setState({ lastRead: null, readingMarker: null });
        Object.defineProperty(HTMLElement.prototype, 'scrollIntoView', {
            configurable: true,
            value: scroll,
        });
        vi.stubGlobal(
            'requestAnimationFrame',
            (callback: FrameRequestCallback) => {
                callback(0);
                return 1;
            },
        );
        vi.stubGlobal('cancelAnimationFrame', vi.fn());
    });
    afterEach(() => {
        cleanup();
        scroll.mockClear();
        vi.unstubAllGlobals();
    });
    function route(url: string) {
        return (
            <MemoryRouter initialEntries={[url]}>
                <Routes>
                    <Route path="/surah/:id" element={<Reader />} />
                </Routes>
            </MemoryRouter>
        );
    }
    it('waits for rows, then scrolls to an explicit verse instead of losing the link', async () => {
        const view = render(route('/surah/2?ayah=3&mode=normal'));
        expect(scroll).not.toHaveBeenCalled();
        fixture.quranData = [surah];
        fixture.isLoading = false;
        view.rerender(route('/surah/2?ayah=3&mode=normal'));
        await waitFor(() => expect(scroll).toHaveBeenCalled());
        expect(scroll.mock.contexts[0]).toHaveAttribute('id', 'ayah-10');
    });
    it.each([
        ['mushaf', 'Image'],
        ['digital', 'Digital'],
    ])(
        'opens the marker exact page in %s instead of the automatic page',
        async (mode, label) => {
            useReadingStore.setState({
                lastRead: {
                    surahId: 2,
                    ayahId: 0,
                    ayahNumber: 2,
                    surahName: 'Test',
                    page: 20,
                    readingMode: 'normal',
                },
            });
            fixture.quranData = [surah];
            fixture.isLoading = false;
            render(route(`/surah/2?ayah=1&page=7&mode=${mode}&edition=madina`));
            expect(
                await screen.findByText(`${label} page 7`),
            ).toBeInTheDocument();
            expect(useSettingsStore.getState().mushafEdition).toBe('madina');
        },
    );
    it('keeps the mode chosen on the home page when browsing a surah without explicit resume parameters', async () => {
        useSettingsStore.setState({ readingMode: 'digital' });
        useReadingStore.setState({
            lastRead: {
                surahId: 2,
                ayahId: 8,
                ayahNumber: 1,
                surahName: 'Test',
                readingMode: 'normal',
            },
        });
        fixture.quranData = [surah];
        fixture.isLoading = false;
        render(route('/surah/2'));
        expect(await screen.findByText('Digital page 2')).toBeInTheDocument();
        expect(useSettingsStore.getState().readingMode).toBe('digital');
    });
});
