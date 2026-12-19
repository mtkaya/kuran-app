import positions from './diyanetAyahMarkers.json';

export interface AyahImageMarker {
    page: number;
    surah: number;
    ayah: number;
    x: number;
    y: number;
    width: number;
    height: number;
}

// These bounds identify the existing printed NUMBER medallions, not word or
// verse-text polygons. Never apply another edition's geometry to these images.
const byAddress = new Map<string, AyahImageMarker>();
for (const row of positions.pages) {
    for (const [surah, ayah, x, y, width, height] of row.markers) {
        byAddress.set(`${surah}:${ayah}`, { page: row.page, surah, ayah, x, y, width, height });
    }
}

export const AYAH_MARKER_COORDINATE_SPACE = positions.coordinateSpace;

export function ayahImageMarker(edition: string, surah: number | null, ayah: number | null): AyahImageMarker | null {
    if (edition !== positions.edition || !Number.isInteger(surah) || !Number.isInteger(ayah)) return null;
    return byAddress.get(`${surah}:${ayah}`) ?? null;
}
