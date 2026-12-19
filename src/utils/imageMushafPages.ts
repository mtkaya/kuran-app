import type { Surah } from '../types';
import { SURAH_AYAH_COUNTS } from '../data/pageMapping';
import index from './diyanetPageIndex.json';
import { imageMushafPageCount } from './mushafPageBounds';

const rows = index.pages;
const offsets = Array.from({ length: 114 }, (_, i) =>
    Array.from({ length: i }, (_, j) => SURAH_AYAH_COUNTS[j + 1]).reduce((sum, count) => sum + count, 0));

function ordinal(surah: number, ayah: number): number | null {
    return Number.isInteger(surah) && Number.isInteger(ayah) && surah >= 1 && surah <= 114 && ayah >= 1 && ayah <= SURAH_AYAH_COUNTS[surah]
        ? offsets[surah - 1] + ayah : null;
}

export function imageMushafMappingVerified(edition: string): boolean {
    return edition === 'madina' || index.verification === 'official-rendered-605-pages';
}

// Address existing image files directly. In the local Diyanet PDF extraction,
// file 1 is front matter and printed page 0 is file 2. No saved pin is shifted.
export function imagePageForAyah(edition: string, surah: number, ayah: number, corpus: Surah[]): number | null {
    const target = ordinal(surah, ayah);
    if (target === null || !imageMushafMappingVerified(edition)) return null;
    if (edition === 'madina') return corpus.find(s => s.id === surah)?.ayahs.find(a => a.ayah_number === ayah)?.page ?? null;
    let low = 0, high = rows.length;
    while (low < high) {
        const middle = Math.floor((low + high) / 2);
        if (ordinal(rows[middle][1], rows[middle][2])! <= target) low = middle + 1;
        else high = middle;
    }
    return low > 0 ? rows[low - 1][0] + index.imageOffset : null;
}

export function firstAyahOnImagePage(edition: string, imagePage: number, corpus: Surah[]): { surah: number; ayah: number; id: number } | null {
    if (!Number.isInteger(imagePage) || imagePage < 1 || imagePage > imageMushafPageCount(edition) || !imageMushafMappingVerified(edition)) return null;
    if (edition === 'madina') {
        for (const surah of corpus) {
            const ayah = surah.ayahs.find(a => a.page === imagePage);
            if (ayah) return { surah: surah.id, ayah: ayah.ayah_number, id: ayah.id };
        }
        return null;
    }
    const row = rows[imagePage - index.imageOffset];
    return row ? { surah: row[1], ayah: row[2], id: ordinal(row[1], row[2])! } : null;
}
