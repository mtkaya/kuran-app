import { LanguageCode } from '../context/LanguageContext';
import { Ayah } from '../types';
import manifest from '../data/sharedTranslationRanges.json';

export type VerifiedTranslationRange = typeof manifest.ranges[number];
export interface ReadingPassage {
    ayahs: Ayah[];
    range: VerifiedTranslationRange | null;
}

/** Only publisher-labelled, reviewed ranges may suppress a repeated meal.
 * Equality alone is deliberately insufficient. Partial/mismatched ranges
 * fall back to independent ayahs without hiding any text.
 */
export function buildReadingPassages(ayahs: Ayah[], language: LanguageCode): ReadingPassage[] {
    const passages: ReadingPassage[] = [];
    for (let index = 0; index < ayahs.length;) {
        const first = ayahs[index];
        const range = language === manifest.language
            ? manifest.ranges.find(item => item.surah === first.surah_id && item.start === first.ayah_number)
            : undefined;
        const count = range ? range.end - range.start + 1 : 1;
        const members = ayahs.slice(index, index + count);
        const verified = range && count > 1 && members.length === count && first.text_meal.trim() !== '' &&
            members.every((ayah, offset) =>
                ayah.surah_id === range.surah && ayah.ayah_number === range.start + offset &&
                ayah.id === first.id + offset && ayah.text_meal === first.text_meal
            );
        passages.push({ ayahs: verified ? members : [first], range: verified ? range : null });
        index += verified ? count : 1;
    }
    return passages;
}

export function passageRange(passage: ReadingPassage): string {
    return passage.range ? `${passage.range.start}–${passage.range.end}` : String(passage.ayahs[0].ayah_number);
}

// A shared-meal copy/card must cite the whole range and include its Arabic
// ayahs once each. Individual note/bookmark/audio actions still use the
// selected original Ayah, never this presentation-only composition.
export function passageCardAyah(passage: ReadingPassage): Ayah {
    return { ...passage.ayahs[0], text_arabic: passage.ayahs.map(ayah => ayah.text_arabic).join('\n\n') };
}

export function copyPassageText(passage: ReadingPassage, surahName: string): string {
    return `${passageCardAyah(passage).text_arabic}\n\n${passage.ayahs[0].text_meal}\n\n— ${surahName}: ${passageRange(passage)}`;
}

export function sharedTranslationSource(range: VerifiedTranslationRange): string | undefined {
    return manifest.sources.find(source => source.id === range.sourceId)?.url;
}
