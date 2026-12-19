import type { LanguageCode } from '../context/LanguageContext';
import { PAGE_COUNT } from '../data/pageMapping';
import type { Ayah, Surah } from '../types';
import { buildReadingPassages, ReadingPassage } from './readingPassages';

export interface DigitalPagePassage {
    surah: Surah;
    // The complete, reviewed range determines the label/meal even when a
    // page boundary splits it. Only visibleAyahs are rendered in Arabic.
    passage: ReadingPassage;
    visibleAyahs: Ayah[];
}

export function validDigitalPage(value: string): number | null {
    if (!/^\d+$/.test(value.trim())) return null;
    const page = Number(value);
    return Number.isInteger(page) && page >= 1 && page <= PAGE_COUNT ? page : null;
}

export function digitalPagePassages(surahs: Surah[], page: number, language: LanguageCode): DigitalPagePassage[] {
    if (validDigitalPage(String(page)) === null) return [];
    return surahs.flatMap(surah => {
        if (!surah.ayahs.some(ayah => ayah.page === page)) return [];
        return buildReadingPassages(surah.ayahs, language).flatMap(passage => {
            const visibleAyahs = passage.ayahs.filter(ayah => ayah.page === page);
            return visibleAyahs.length ? [{ surah, passage, visibleAyahs }] : [];
        });
    });
}
