// Search Store
import { create } from 'zustand';
import { Surah, Ayah } from '../types';
import { getQuranDataAsync } from '../data/quran';
import { matchesQuery } from '../utils/searchUtils';
import { LanguageCode } from '../context/LanguageContext';

export type SearchFilter = 'all' | 'arabic' | 'translation';

export interface SearchResult {
    surah: Surah;
    ayah: Ayah;
    matchType: 'arabic' | 'translation' | 'surah_name';
}

interface SearchState {
    query: string;
    filter: SearchFilter;
    results: SearchResult[];
    isSearching: boolean;

    setQuery: (query: string) => void;
    setFilter: (filter: SearchFilter) => void;
    search: (language: LanguageCode) => void;
    clearSearch: () => void;
    cancelSearch: () => void;
}

// Query equality alone cannot identify a search: filters/languages can change,
// and a reader can clear a query then type the same text again.
let searchGeneration = 0;

export const useSearchStore = create<SearchState>((set, get) => ({
    query: '',
    filter: 'all',
    results: [],
    isSearching: false,

    setQuery: (query) => {
        if (get().query === query) return;
        searchGeneration++;
        set({ query, results: [], isSearching: false });
    },

    setFilter: (filter) => {
        if (get().filter === filter) return;
        searchGeneration++;
        set({ filter, results: [], isSearching: false });
    },

    search: (language) => {
        const { query, filter } = get();
        const generation = ++searchGeneration;
        const isCurrentSearch = () => generation === searchGeneration;

        if (query.trim().length < 2) {
            set({ results: [], isSearching: false });
            return;
        }

        set({ isSearching: true, results: [] });

        // Load data asynchronously
        getQuranDataAsync(language).then((quranData) => {
            if (!isCurrentSearch()) return;

            const results: SearchResult[] = [];
            let surahIndex = 0;

            // Time-slicing search
            const processBatch = () => {
                if (!isCurrentSearch()) return;

                const startTime = performance.now();

                // Process for up to 12ms to maintain 60fps
                while (surahIndex < quranData.length && performance.now() - startTime < 12) {
                    const surah = quranData[surahIndex];

                    // Search in surah name
                    if (filter === 'all' && (matchesQuery(surah.name_turkish, query) || matchesQuery(surah.name_arabic, query))) {
                        if (surah.ayahs.length > 0) {
                            results.push({
                                surah,
                                ayah: surah.ayahs[0],
                                matchType: 'surah_name',
                            });
                        }
                    }

                    // Search in ayahs
                    // Inner loop optimization: also break if time budget exceeded?
                    // Surahs can be large (Bakara 286 ayahs).
                    // Ideally we should process fewer ayahs if needed. 
                    // But processing one surah at a time is usually okay unless it's very large.
                    // Improve: loop ayahs manually?
                    // For simplicity, we process one Surah fully. 

                    for (const ayah of surah.ayahs) {
                        // Check limiting
                        if (results.length >= 50) break;

                        // Check Arabic
                        if ((filter === 'all' || filter === 'arabic') && matchesQuery(ayah.text_arabic, query)) {
                            results.push({
                                surah,
                                ayah,
                                matchType: 'arabic',
                            });
                            continue; // Don't add duplicate
                        }

                        // Check translation
                        if ((filter === 'all' || filter === 'translation') && matchesQuery(ayah.text_meal, query)) {
                            results.push({
                                surah,
                                ayah,
                                matchType: 'translation',
                            });
                        }
                    }

                    if (results.length >= 50) break;
                    surahIndex++;
                }

                if (results.length >= 50 || surahIndex >= quranData.length) {
                    set({ results, isSearching: false });
                } else {
                    // Continue in next frame
                    setTimeout(processBatch, 0);
                }
            };

            // Start processing
            setTimeout(processBatch, 0);
        }).catch(() => {
            // Data failed to load — never leave the UI stuck in "searching"
            if (isCurrentSearch()) {
                set({ results: [], isSearching: false });
            }
        });
    },

    clearSearch: () => {
        searchGeneration++;
        set({ query: '', results: [], isSearching: false });
    },

    cancelSearch: () => {
        searchGeneration++;
        set({ results: [], isSearching: false });
    },
}));
