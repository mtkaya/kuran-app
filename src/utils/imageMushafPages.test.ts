import { describe, expect, it } from 'vitest';
import raw from '../data/ar.json';
import type { Surah } from '../types';
import index from './diyanetPageIndex.json';
import { firstAyahOnImagePage, imagePageForAyah, imageMushafMappingVerified } from './imageMushafPages';
import { imageMushafPageCount, readingPageLimit } from './mushafPageBounds';
import { readFileSync, readdirSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Numeric metadata only: no scripture is generated or changed by these tests.
const corpus: Surah[] = raw.data.surahs.map(surah => ({
    id: surah.number, name_arabic: '', name_turkish: '', verse_count: surah.ayahs.length,
    ayahs: surah.ayahs.map(ayah => ({ id: ayah.number, surah_id: surah.number, ayah_number: ayah.numberInSurah,
        page: ayah.page, text_arabic: '', text_meal: '' })),
}));
const allAyahs = corpus.flatMap(surah => surah.ayahs);

describe('verified edition-specific image page addresses', () => {
    it('keeps the checked numeric index and every original local image bound to the review manifest', () => {
        const proof = JSON.parse(readFileSync(resolve('docs/store-release/diyanet-page-index-20261219.json'), 'utf8'));
        expect(createHash('sha256').update(JSON.stringify(index.pages)).digest('hex')).toBe(proof.numericIndexSha256);
        const folder = resolve('public/mushaf/diyanet-webp');
        const files = readdirSync(folder).filter(file => /^page-\d{3}\.webp$/.test(file)).sort();
        const hash = createHash('sha256');
        for (const file of files) hash.update(file + '\0').update(readFileSync(resolve(folder, file)));
        expect(files).toHaveLength(proof.imageCount);
        expect(hash.digest('hex')).toBe(proof.imageSetSha256);
    });
    it('covers all 114 surahs and 6236 ayahs once, in order, across the 605 official Diyanet pages', () => {
        expect(index.verification).toBe('official-rendered-605-pages');
        expect(index.pages).toHaveLength(605);
        expect(index.imageOffset).toBe(2);
        let cursor = 0;
        for (const [position, row] of index.pages.entries()) {
            const [page, firstSurah, firstAyah, lastSurah, lastAyah, count] = row;
            expect(page).toBe(position);
            const first = allAyahs[cursor], last = allAyahs[cursor + count - 1];
            expect([first.surah_id, first.ayah_number]).toEqual([firstSurah, firstAyah]);
            expect([last.surah_id, last.ayah_number]).toEqual([lastSurah, lastAyah]);
            expect(firstAyahOnImagePage('diyanet', page + 2, corpus)).toEqual({ surah: firstSurah, ayah: firstAyah, id: first.id });
            for (const ayah of allAyahs.slice(cursor, cursor + count)) {
                expect(imagePageForAyah('diyanet', ayah.surah_id, ayah.ayah_number, corpus)).toBe(page + 2);
            }
            cursor += count;
        }
        expect(cursor).toBe(6236);
        expect(corpus).toHaveLength(114);
    });

    it('keeps every Medine corpus page unchanged and never treats the Diyanet cover as text', () => {
        for (const ayah of allAyahs) expect(imagePageForAyah('madina', ayah.surah_id, ayah.ayah_number, corpus)).toBe(ayah.page);
        expect(firstAyahOnImagePage('diyanet', 1, corpus)).toBeNull();
        expect(imagePageForAyah('diyanet', 1, 1, corpus)).toBe(2);
        expect(imagePageForAyah('diyanet', 2, 1, corpus)).toBe(3);
        expect(imagePageForAyah('diyanet', 2, 6, corpus)).toBe(4);
        expect(imagePageForAyah('diyanet', 114, 6, corpus)).toBe(606);
        expect(imageMushafMappingVerified('diyanet')).toBe(true);
    });

    it.each([[0, 1], [115, 1], [1, 0], [1, 8], [114, 7], [2, NaN]])('rejects an invalid numeric reference %s:%s', (surah, ayah) => {
        expect(imagePageForAyah('diyanet', surah, ayah, corpus)).toBeNull();
    });

    it('bounds Diyanet image files separately without enlarging digital or Medine page limits', () => {
        expect(imageMushafPageCount('diyanet')).toBe(606);
        expect(imageMushafPageCount('madina')).toBe(604);
        expect(readingPageLimit('mushaf', 'diyanet')).toBe(606);
        expect(readingPageLimit('digital', 'diyanet')).toBe(604);
        expect(readingPageLimit('mushaf', undefined)).toBe(604);
        expect(firstAyahOnImagePage('diyanet', 607, corpus)).toBeNull();
        expect(firstAyahOnImagePage('diyanet', 0, corpus)).toBeNull();
        expect(firstAyahOnImagePage('diyanet', 4.5, corpus)).toBeNull();
    });
});
