// Search store error handling tests
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Surah } from '../types';

vi.mock('../data/quran', () => ({
    getQuranDataAsync: vi.fn(),
}));

import { getQuranDataAsync } from '../data/quran';
import { useSearchStore } from './searchStore';
import { LanguageCode } from '../context/LanguageContext';

const TR = 'tr' as LanguageCode;
const data: Surah[] = [{
    id: 1, name_turkish: 'Fixture', name_arabic: 'Fixture', verse_count: 1,
    ayahs: [{ id: 1, surah_id: 1, ayah_number: 1, text_arabic: 'arabic-token', text_meal: 'translation-token' }],
}];

function deferred() {
    let resolve!: (data: Surah[]) => void;
    let reject!: (error: Error) => void;
    const promise = new Promise<Surah[]>((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
}

describe('searchStore', () => {
    beforeEach(() => {
        useSearchStore.setState({ query: '', filter: 'all', results: [], isSearching: false });
        vi.mocked(getQuranDataAsync).mockReset();
    });

    it('clears the searching flag when data loading fails', async () => {
        vi.mocked(getQuranDataAsync).mockRejectedValue(new Error('offline'));

        useSearchStore.getState().setQuery('rahman');
        useSearchStore.getState().search(TR);
        expect(useSearchStore.getState().isSearching).toBe(true);

        await vi.waitFor(() => {
            expect(useSearchStore.getState().isSearching).toBe(false);
        });
        expect(useSearchStore.getState().results).toEqual([]);
    });

    it('finds matches once data resolves', async () => {
        vi.mocked(getQuranDataAsync).mockResolvedValue([
            {
                id: 1,
                name_turkish: 'Fatiha',
                name_arabic: 'الفاتحة',
                verse_count: 1,
                ayahs: [
                    { id: 1, ayah_number: 1, text_arabic: 'x', text_meal: 'Rahman ve Rahim olan Allah' },
                ],
            },
        ] as never);

        useSearchStore.getState().setQuery('rahman');
        useSearchStore.getState().search(TR);

        await vi.waitFor(() => {
            expect(useSearchStore.getState().isSearching).toBe(false);
        });
        expect(useSearchStore.getState().results.length).toBeGreaterThan(0);
    });

    it('does not let an old translation request overwrite an Arabic filter', async () => {
        const old = deferred();
        vi.mocked(getQuranDataAsync).mockReturnValueOnce(old.promise).mockResolvedValueOnce(data);
        const store = useSearchStore.getState();
        store.setQuery('translation-token');
        store.setFilter('translation');
        store.search(TR);
        store.setFilter('arabic');
        store.search(TR);
        await vi.waitFor(() => expect(useSearchStore.getState().isSearching).toBe(false));
        old.resolve(data);
        await new Promise(resolve => setTimeout(resolve, 20));
        expect(useSearchStore.getState().results).toEqual([]);
    });

    it('does not let an old language request replace newer language results', async () => {
        const old = deferred();
        vi.mocked(getQuranDataAsync).mockReturnValueOnce(old.promise).mockResolvedValueOnce([]);
        const store = useSearchStore.getState();
        store.setQuery('translation-token');
        store.search(TR);
        store.search('en');
        await vi.waitFor(() => expect(useSearchStore.getState().isSearching).toBe(false));
        old.resolve(data);
        await new Promise(resolve => setTimeout(resolve, 20));
        expect(useSearchStore.getState().results).toEqual([]);
    });

    it('does not clear a newer search when an older request rejects', async () => {
        const old = deferred(), latest = deferred();
        vi.mocked(getQuranDataAsync).mockReturnValueOnce(old.promise).mockReturnValueOnce(latest.promise);
        const store = useSearchStore.getState();
        store.setQuery('translation-token');
        store.search(TR);
        store.search('en');
        old.reject(new Error('offline'));
        await Promise.resolve();
        await Promise.resolve();
        expect(useSearchStore.getState().isSearching).toBe(true);
        latest.resolve(data);
        await vi.waitFor(() => expect(useSearchStore.getState().isSearching).toBe(false));
        expect(useSearchStore.getState().results).toHaveLength(1);
    });

    it.each(['', 't', '  '])('clears old results immediately for query %j', query => {
        useSearchStore.setState({ query: 'translation-token', results: [{ surah: data[0], ayah: data[0].ayahs[0], matchType: 'translation' }] });
        useSearchStore.getState().setQuery(query);
        expect(useSearchStore.getState().results).toEqual([]);
        expect(useSearchStore.getState().isSearching).toBe(false);
    });

    it('cancels an in-flight search even when the query returns to the same text', async () => {
        const old = deferred();
        vi.mocked(getQuranDataAsync).mockReturnValueOnce(old.promise);
        const store = useSearchStore.getState();
        store.setQuery('translation-token');
        store.search(TR);
        store.clearSearch();
        store.setQuery('translation-token');
        old.resolve(data);
        await new Promise(resolve => setTimeout(resolve, 20));
        expect(useSearchStore.getState().results).toEqual([]);
    });

    it('only returns surah name matches in the all filter', async () => {
        vi.mocked(getQuranDataAsync).mockResolvedValue(data);
        const store = useSearchStore.getState();
        store.setQuery('Fixture');
        store.setFilter('arabic');
        store.search(TR);
        await vi.waitFor(() => expect(useSearchStore.getState().isSearching).toBe(false));
        expect(useSearchStore.getState().results).toEqual([]);
    });

    it('does not publish a result after the search page cancels its work', async () => {
        const pending = deferred();
        vi.mocked(getQuranDataAsync).mockReturnValueOnce(pending.promise);
        const store = useSearchStore.getState();
        store.setQuery('translation-token');
        store.search(TR);
        store.cancelSearch();
        pending.resolve(data);
        await new Promise(resolve => setTimeout(resolve, 20));
        expect(useSearchStore.getState().results).toEqual([]);
        expect(useSearchStore.getState().isSearching).toBe(false);
        expect(useSearchStore.getState().query).toBe('translation-token');
    });
});
