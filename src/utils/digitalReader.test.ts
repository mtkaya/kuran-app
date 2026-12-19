import { beforeAll, describe, expect, it } from 'vitest';
import { getQuranDataAsync } from '../data/quran';
import manifest from '../data/sharedTranslationRanges.json';
import { getDigitalReaderStrings } from '../i18n/digitalReader';
import type { Surah } from '../types';
import { digitalPagePassages, validDigitalPage } from './digitalReader';

let corpus: Surah[];
beforeAll(async () => { corpus = await getQuranDataAsync('tr'); });
describe('digital page presentation is metadata-only', () => {
    it.each(['0', '605', '-1', '1.5', '1e2', '', 'abc', 'Infinity'])('rejects page %j', value => { expect(validDigitalPage(value)).toBeNull(); });
    it.each([['1', 1], ['604', 604], [' 20 ', 20]])('accepts page %j', (value, page) => { expect(validDigitalPage(value)).toBe(page); });
    it('retains every original object/text exactly once across all 604 pages, including all 114 surahs', () => {
        const before = JSON.stringify(corpus);
        const visible = Array.from({ length: 604 }, (_, index) => digitalPagePassages(corpus, index + 1, 'tr').flatMap(item => item.visibleAyahs)).flat();
        const originals = corpus.flatMap(surah => surah.ayahs);
        expect(visible).toHaveLength(6236); expect(new Set(visible.map(ayah => ayah.surah_id)).size).toBe(114);
        visible.forEach((ayah, index) => expect(ayah).toBe(originals[index]));
        expect(JSON.stringify(corpus)).toBe(before);
        expect(digitalPagePassages(corpus, 0, 'tr')).toEqual([]); expect(digitalPagePassages(corpus, 605, 'tr')).toEqual([]);
    });
    it.each(manifest.ranges)('shows one labelled meal per page for reviewed $surah:$start–$end, even when the range crosses a page boundary', range => {
        const original = corpus[range.surah - 1].ayahs.filter(ayah => ayah.ayah_number >= range.start && ayah.ayah_number <= range.end);
        for (const page of new Set(original.map(ayah => ayah.page!))) {
            const groups = digitalPagePassages(corpus, page, 'tr').filter(item => item.surah.id === range.surah && item.passage.range?.start === range.start);
            expect(groups).toHaveLength(1); expect(groups[0].passage.range).toEqual(range);
            expect(groups[0].passage.ayahs).toEqual(original);
            expect(groups[0].visibleAyahs).toEqual(original.filter(ayah => ayah.page === page));
        }
    });
    it('does not merge unreviewed equal meals or another language', () => {
        const records = corpus[1].ayahs.filter(ayah => ayah.ayah_number === 65 || ayah.ayah_number === 66);
        expect(records[0].text_meal).toBe(records[1].text_meal);
        for (const page of new Set(records.map(ayah => ayah.page!))) {
            const groups = digitalPagePassages(corpus, page, 'tr').filter(item => item.visibleAyahs.some(ayah => records.includes(ayah)));
            expect(groups.every(item => !item.passage.range && item.visibleAyahs.length === 1)).toBe(true);
        }
        const groups = digitalPagePassages(corpus, 7, 'en').filter(item => item.visibleAyahs.some(ayah => ayah.ayah_number === 45 || ayah.ayah_number === 46));
        expect(groups).toHaveLength(2); expect(groups.every(item => item.passage.range === null)).toBe(true);
    });
    it('has the same non-empty menu keys in all nine languages', () => {
        const keys = Object.keys(getDigitalReaderStrings('tr')).sort();
        for (const language of ['tr', 'en', 'de', 'fr', 'zh', 'ar', 'id', 'ur', 'bn'] as const) {
            const strings = getDigitalReaderStrings(language);
            expect(Object.keys(strings).sort()).toEqual(keys); expect(Object.values(strings).every(value => value.trim().length > 0)).toBe(true);
        }
    });
});
