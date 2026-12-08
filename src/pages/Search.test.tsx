import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Search from './Search';
import { useSearchStore } from '../store/searchStore';
import { getQuranDataAsync } from '../data/quran';
import { Surah } from '../types';

const context = vi.hoisted(() => ({ language: 'tr' as 'tr' | 'en' }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: context.language }) }));
vi.mock('../data/quran', () => ({ getQuranDataAsync: vi.fn() }));

const data: Surah[] = [{
    id: 1, name_turkish: 'Fixture', name_arabic: 'Fixture', verse_count: 1,
    ayahs: [{ id: 1, surah_id: 1, ayah_number: 1, text_arabic: '', text_meal: 'translation-token' }],
}];

describe('search page lifecycle', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.mocked(getQuranDataAsync).mockReset();
        context.language = 'tr';
        useSearchStore.getState().clearSearch();
        useSearchStore.getState().setQuery('translation-token');
        useSearchStore.getState().setFilter('translation');
    });
    afterEach(() => {
        cleanup();
        vi.useRealTimers();
    });

    it('removes previous results when the reader shrinks the query below two characters', async () => {
        vi.mocked(getQuranDataAsync).mockResolvedValue(data);
        render(<MemoryRouter><Search /></MemoryRouter>);
        await act(async () => { await vi.runAllTimersAsync(); });
        expect(screen.getByRole('link')).toBeInTheDocument();
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 't' } });
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(useSearchStore.getState().isSearching).toBe(false);
    });

    it('invalidates the previous language immediately, including during the debounce delay', async () => {
        let resolve!: (value: Surah[]) => void;
        vi.mocked(getQuranDataAsync)
            .mockReturnValueOnce(new Promise<Surah[]>(res => { resolve = res; }))
            .mockResolvedValueOnce([]);
        const view = render(<MemoryRouter><Search /></MemoryRouter>);
        await act(async () => { await vi.advanceTimersByTimeAsync(300); });
        context.language = 'en';
        view.rerender(<MemoryRouter><Search /></MemoryRouter>);
        await act(async () => { resolve(data); await vi.runAllTimersAsync(); });
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(getQuranDataAsync).toHaveBeenLastCalledWith('en');
    });

    it('does not publish pending results after leaving the search page', async () => {
        let resolve!: (value: Surah[]) => void;
        vi.mocked(getQuranDataAsync).mockReturnValueOnce(new Promise<Surah[]>(res => { resolve = res; }));
        const view = render(<MemoryRouter><Search /></MemoryRouter>);
        await act(async () => { await vi.advanceTimersByTimeAsync(300); });
        view.unmount();
        await act(async () => { resolve(data); await vi.runAllTimersAsync(); });
        expect(useSearchStore.getState().results).toEqual([]);
        expect(useSearchStore.getState().isSearching).toBe(false);
    });
});
