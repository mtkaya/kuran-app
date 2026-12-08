import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import manifest from './sharedTranslationRanges.json';
import turkish from './tr.json';
import arabic from './ar.json';
import { LANGUAGES } from '../context/LanguageContext';
import { getReaderStrings } from '../i18n/readerStrings';

describe('reviewed shared-translation manifest (metadata, never replacement text)', () => {
    it('has traceable sources and non-overlapping, bounded ayah ranges', () => {
        expect(manifest.edition).toBe('tr.diyanet');
        expect(manifest.ranges).toHaveLength(37);
        expect(new Set(manifest.sources.map(source => source.id)).size).toBe(manifest.sources.length);
        const seen = new Set<string>();
        for (const range of manifest.ranges) {
            const source = manifest.sources.find(item => item.id === range.sourceId);
            expect(source?.url).toMatch(/^https:\/\//);
            expect(source?.sha256).toMatch(/^[a-f0-9]{64}$/);
            expect(range.start).toBeGreaterThanOrEqual(1);
            expect(range.end).toBeGreaterThan(range.start);
            expect(range.end).toBeLessThanOrEqual(turkish.data.surahs[range.surah - 1].ayahs.length);
            for (let number = range.start; number <= range.end; number++) {
                const key = `${range.surah}:${number}`;
                expect(seen.has(key)).toBe(false);
                seen.add(key);
            }
            expect(Object.keys(range).sort()).toEqual(['end', 'sourceId', 'start', 'surah', 'textSha256']);
        }
    });

    it.each(manifest.ranges)('pins exact source text and Arabic alignment for $surah:$start–$end', range => {
        const members = turkish.data.surahs[range.surah - 1].ayahs.slice(range.start - 1, range.end);
        const originals = arabic.data.surahs[range.surah - 1].ayahs.slice(range.start - 1, range.end);
        members.forEach((ayah, index) => {
            expect(createHash('sha256').update(ayah.text).digest('hex')).toBe(range.textSha256);
            expect(ayah.numberInSurah).toBe(range.start + index);
            expect(ayah.number).toBe(originals[index].number);
            expect(ayah.numberInSurah).toBe(originals[index].numberInSurah);
        });
    });

    it('has a complete set of new reader labels in all supported languages', () => {
        const keys = Object.keys(getReaderStrings('tr')).sort();
        LANGUAGES.forEach(({ code }) => {
            const strings = getReaderStrings(code);
            expect(Object.keys(strings).sort()).toEqual(keys);
            Object.values(strings).forEach(value => expect(value.trim()).not.toBe(''));
        });
    });
});
