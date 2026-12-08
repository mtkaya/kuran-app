import { beforeAll, describe, expect, it } from 'vitest';
import { getQuranDataAsync } from '../data/quran';
import { Surah } from '../types';
import { buildReadingPassages, copyPassageText, passageCardAyah, passageRange } from './readingPassages';

let data: Surah[];
beforeAll(async () => { data = await getQuranDataAsync('tr'); });
const ayahs = (surah: number, start: number, end: number) =>
    data[surah - 1].ayahs.filter(ayah => ayah.ayah_number >= start && ayah.ayah_number <= end);

describe('source-verified reading passages', () => {
    it('groups Bakara 45–46 but preserves both original Arabic ayahs', () => {
        const original = ayahs(2, 45, 47);
        const result = buildReadingPassages(original, 'tr');
        expect(result).toHaveLength(2);
        expect(passageRange(result[0])).toBe('45–46');
        expect(result[0].ayahs).toEqual(original.slice(0, 2));
        expect(result[1].ayahs[0]).toBe(original[2]);
    });

    it.each([[20, 25, 35], [26, 124, 135], [37, 45, 47], [113, 1, 5], [114, 1, 6]])(
        'uses the complete verified range %i:%i–%i', (surah, start, end) => {
            const result = buildReadingPassages(ayahs(surah, start, end), 'tr');
            expect(result).toHaveLength(1);
            expect(result[0].ayahs).toHaveLength(end - start + 1);
            expect(passageRange(result[0])).toBe(`${start}–${end}`);
        }
    );

    it('does not infer a range from identical text alone', () => {
        const original = ayahs(2, 65, 66);
        expect(original[0].text_meal).toBe(original[1].text_meal);
        expect(buildReadingPassages(original, 'tr')).toHaveLength(2);
    });

    it('never groups translations from another edition/language', () => {
        expect(buildReadingPassages(ayahs(2, 45, 46), 'en')).toHaveLength(2);
        expect(buildReadingPassages(ayahs(2, 45, 46), 'ar')).toHaveLength(2);
    });

    it('falls back without hiding partial, mismatched, blank or misindexed records', () => {
        const [first, second] = ayahs(2, 45, 46);
        const invalid = [
            [second], [first], [first, { ...second, text_meal: '' }],
            [first, { ...second, ayah_number: 47 }], [first, { ...second, id: second.id + 1 }],
            [first, { ...second, surah_id: 3 }],
            [{ ...first, text_meal: '' }, { ...second, text_meal: '' }],
        ];
        for (const records of invalid) {
            const result = buildReadingPassages(records, 'tr');
            expect(result).toHaveLength(records.length);
            expect(result.every(passage => passage.range === null)).toBe(true);
            expect(result.flatMap(passage => passage.ayahs)).toEqual(records);
        }
        expect(buildReadingPassages([], 'tr')).toEqual([]);
    });

    it('preserves the order, object identity and content of all 6236 ayahs', () => {
        const snapshot = JSON.stringify(data);
        const original = data.flatMap(surah => surah.ayahs);
        const flattened = data.flatMap(surah => buildReadingPassages(surah.ayahs, 'tr').flatMap(passage => passage.ayahs));
        expect(flattened).toHaveLength(6236);
        flattened.forEach((ayah, index) => expect(ayah).toBe(original[index]));
        expect(JSON.stringify(data)).toBe(snapshot);
    });

    it('copies/shares every original Arabic ayah, one meal and the whole range', () => {
        const original = ayahs(2, 45, 46);
        const passage = buildReadingPassages(original, 'tr')[0];
        const card = passageCardAyah(passage);
        expect(card.text_arabic).toBe(original.map(ayah => ayah.text_arabic).join('\n\n'));
        expect(card.text_meal).toBe(original[0].text_meal);
        const copy = copyPassageText(passage, data[1].name_turkish);
        expect(copy.split(original[0].text_meal)).toHaveLength(2);
        expect(copy).toContain('— Bakara: 45–46');
        original.forEach(ayah => expect(copy).toContain(ayah.text_arabic));
    });
});
