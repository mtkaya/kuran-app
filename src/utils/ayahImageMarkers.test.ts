import { describe, expect, it } from 'vitest';
import { ayahImageMarker, AYAH_MARKER_COORDINATE_SPACE } from './ayahImageMarkers';
import positions from './diyanetAyahMarkers.json';
import index from './diyanetPageIndex.json';
import evidence from '../../docs/store-release/diyanet-page-index-20261219.json';
import markerEvidence from '../../docs/store-release/diyanet-ayah-markers-20261219.json';
import { createHash } from 'node:crypto';
import { SURAH_AYAH_COUNTS } from '../data/pageMapping';

describe('image-bound numeric ayah markers', () => {
    it('covers exactly 6236 unique addresses on their independently indexed Diyanet pages', () => {
        expect(positions.pages).toHaveLength(605);
        expect(positions.imageSetSha256).toBe(evidence.imageSetSha256);
        expect(positions.numericIndexSha256).toBe(evidence.numericIndexSha256);
        expect(createHash('sha256').update(JSON.stringify(positions.pages)).digest('hex')).toBe(markerEvidence.coordinatePagesSha256);
        expect(markerEvidence.automaticNumericShapeMatches + markerEvidence.manualReviewAddresses.length).toBe(6236);
        expect(AYAH_MARKER_COORDINATE_SPACE).toEqual({ width: 1123, height: 1625, origin: 'top-left' });
        const addresses = new Set<string>();
        for (const [i, row] of positions.pages.entries()) {
            const expected = index.pages[i];
            expect(row.page).toBe(expected[0] + index.imageOffset);
            expect(row.markers).toHaveLength(expected[5]);
            expect(row.markers[0].slice(0, 2)).toEqual(expected.slice(1, 3));
            expect(row.markers[row.markers.length - 1].slice(0, 2)).toEqual(expected.slice(3, 5));
            for (const [surah, ayah, x, y, width, height] of row.markers) {
                const key = `${surah}:${ayah}`;
                expect(addresses.has(key)).toBe(false);
                addresses.add(key);
                expect(ayahImageMarker('diyanet', surah, ayah)).toEqual({ page: row.page, surah, ayah, x, y, width, height });
                for (const n of [x, y, width, height]) expect(Number.isInteger(n)).toBe(true);
                expect(x).toBeGreaterThan(0); expect(y).toBeGreaterThan(0);
                expect(width).toBeGreaterThan(0); expect(height).toBeGreaterThan(0);
                expect(x + width).toBeLessThan(1123); expect(y + height).toBeLessThan(1625);
            }
        }
        expect(addresses.size).toBe(6236);
        for (let surah = 1; surah <= 114; surah++) {
            for (let ayah = 1; ayah <= SURAH_AYAH_COUNTS[surah]; ayah++) expect(addresses.has(`${surah}:${ayah}`)).toBe(true);
        }
    });

    it('uses reviewed numeric medallions rather than interpolating verse length', () => {
        expect(ayahImageMarker('diyanet', 2, 25)).toMatchObject({ page: 6, x: 284, y: 444, width: 37, height: 39 });
        expect(ayahImageMarker('diyanet', 2, 26)).toMatchObject({ page: 6, x: 701, y: 890, width: 39, height: 39 });
        expect(ayahImageMarker('diyanet', 1, 7)?.page).toBe(2);
        expect(ayahImageMarker('diyanet', 114, 6)?.page).toBe(606);
    });

    it.each([['madina', 2, 25], ['unknown', 2, 25], ['diyanet', null, 25],
        ['diyanet', 2, null], ['diyanet', 0, 1], ['diyanet', 114, 7], ['diyanet', 2, 1.5]] as const)
    ('never guesses a marker for an unsupported address (%s, %s, %s)', (edition, surah, ayah) => {
        expect(ayahImageMarker(edition, surah, ayah)).toBeNull();
    });
});
