import { describe, expect, it } from 'vitest';
import { readingHref, readingTarget } from './readingTarget';
const saved = {
    surahId: 2,
    ayahId: 0,
    ayahNumber: 90,
    surahName: 'Test',
    page: 14,
    readingMode: 'digital' as const,
};
describe('explicit resume targets', () => {
    it('keeps final Diyanet image-file addresses without accepting them for other reading modes', () => {
        const marker = { ...saved, surahId: 114, ayahNumber: 6, page: 606, readingMode: 'mushaf' as const, mushafEdition: 'diyanet' };
        expect(readingTarget(114, readingHref(marker).split('?')[1], null)).toMatchObject({ page: 606, readingMode: 'mushaf', mushafEdition: 'diyanet' });
        for (const mode of ['digital', 'normal']) expect(readingTarget(114, `?ayah=6&page=606&mode=${mode}&edition=diyanet`, null)).not.toHaveProperty('page');
        expect(readingTarget(114, '?ayah=6&page=606&mode=mushaf&edition=madina', null)).not.toHaveProperty('page');
        expect(readingTarget(114, '?ayah=6&page=607&mode=mushaf&edition=diyanet', null)).not.toHaveProperty('page');
    });
    it('does not change the image edition when opening a normal verse marker', () => {
        expect(
            readingHref({
                ...saved,
                readingMode: 'normal',
                mushafEdition: 'madina',
            }),
        ).not.toContain('edition=');
    });
    it('roundtrips page, mode and edition independently from automatic progress', () => {
        const marker = {
            ...saved,
            ayahNumber: 45,
            page: 7,
            readingMode: 'mushaf' as const,
            mushafEdition: 'madina',
        };
        expect(
            readingTarget(2, readingHref(marker).split('?')[1], saved),
        ).toMatchObject({ ...marker, surahName: '' });
    });
    it('only restores automatic progress for the same surah', () => {
        expect(readingTarget(2, '', saved)).toEqual(saved);
        expect(readingTarget(114, '', saved)).toBeNull();
    });
    it('ignores invalid query fields and bounds pages', () => {
        expect(
            readingTarget(2, '?ayah=3&page=999&mode=bad&edition=bad', saved),
        ).toEqual({ surahId: 2, ayahId: 0, ayahNumber: 3, surahName: '' });
        expect(readingTarget(2, '?ayah=-1', saved)).toEqual(saved);
        expect(readingTarget(114, '?ayah=7', saved)).toBeNull();
        expect(readingTarget(115, '?ayah=1', saved)).toBeNull();
        expect(readingTarget(1, '?ayah=8', null)).toBeNull();
    });
});
