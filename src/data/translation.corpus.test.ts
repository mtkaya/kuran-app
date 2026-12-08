// Source text is copied verbatim into the fixture from the verified Tanzil
// download; never reconstruct Quran translations from memory in this test.
import { createHash } from 'node:crypto';
import { beforeEach, describe, expect, it } from 'vitest';
import arabic from './ar.json';
import turkish from './tr.json';
import reference from './fixtures/tr.diyanet-ali-imran-177-178.json';
import { clearLanguageCache, getQuranDataAsync } from './quran';

type TranslationRow = readonly [number, number, number, string];

const rows: TranslationRow[] = turkish.data.surahs.flatMap((surah) =>
    surah.ayahs.map((ayah) =>
        [surah.number, ayah.numberInSurah, ayah.number, ayah.text] as const
    )
);

function hashRows(records: readonly TranslationRow[]): string {
    return createHash('sha256').update(JSON.stringify(records)).digest('hex');
}

function getBundledAyah(surahNumber: number, ayahNumber: number) {
    const surah = turkish.data.surahs.find((item) => item.number === surahNumber);
    const ayah = surah?.ayahs.find((item) => item.numberInSurah === ayahNumber);
    if (!ayah) throw new Error(`Missing translation: ${surahNumber}:${ayahNumber}`);
    return ayah;
}

describe('source-verified Turkish translation correction', () => {
    beforeEach(() => {
        clearLanguageCache();
    });

    it.each(reference.ayahs)(
        'matches the exact Tanzil text and global number for $surah:$ayah',
        ({ surah, ayah, globalNumber, text }) => {
            const actual = getBundledAyah(surah, ayah);
            expect(actual.number).toBe(globalNumber);
            expect(actual.text).toBe(text);
        }
    );

    it('retains all 114 surahs and 6236 unique, correctly aligned ayah references', () => {
        expect(turkish.data.surahs).toHaveLength(114);
        expect(rows).toHaveLength(6236);
        expect(new Set(rows.map(([surah, ayah]) => `${surah}:${ayah}`)).size).toBe(6236);
        expect(rows.map(([, , globalNumber]) => globalNumber)).toEqual(
            Array.from({ length: 6236 }, (_, index) => index + 1)
        );
        expect(rows.map(([surah, ayah, globalNumber]) => [surah, ayah, globalNumber]))
            .toEqual(arabic.data.surahs.flatMap((surah) =>
                surah.ayahs.map((ayah) => [surah.number, ayah.numberInSurah, ayah.number])
            ));
    });

    // These hashes pin the deliberately narrow scope of this correction.
    // Future reviewed translation changes must explicitly update the baseline.
    it('leaves every one of the other 6234 translations unchanged from main', () => {
        const unchanged = rows.filter(([surah, ayah]) =>
            !(surah === 3 && (ayah === 177 || ayah === 178))
        );
        expect(unchanged).toHaveLength(6234);
        expect(hashRows(unchanged)).toBe(reference.unchangedBaseline.nonTargetAyahsSha256);
    });

    it('preserves all 286 Bakara translations, including 27 and 160', () => {
        const bakara = rows.filter(([surah]) => surah === 2);
        expect(bakara).toHaveLength(286);
        expect(hashRows(bakara)).toBe(reference.unchangedBaseline.bakaraAyahsSha256);
    });

    it.each(reference.ayahs)(
        'exposes the corrected $surah:$ayah text through the reader data loader',
        async ({ surah, ayah, globalNumber, text }) => {
            const data = await getQuranDataAsync('tr');
            const actual = data.find((item) => item.id === surah)?.ayahs
                .find((item) => item.ayah_number === ayah);
            expect(actual).toMatchObject({
                id: globalNumber,
                surah_id: surah,
                ayah_number: ayah,
                text_meal: text,
            });
            const originalArabic = arabic.data.surahs.find((item) => item.number === surah)
                ?.ayahs.find((item) => item.numberInSurah === ayah)?.text;
            expect(actual?.text_arabic).toBe(originalArabic);
        }
    );
});
