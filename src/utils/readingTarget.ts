import { ReadingMode, ReadingPosition } from '../storage/types';
import { SURAH_AYAH_COUNTS } from '../data/pageMapping';
import { readingPageLimit } from './mushafPageBounds';

export function readingHref(position: ReadingPosition): string {
    const params = new URLSearchParams({ ayah: String(position.ayahNumber) });
    if (position.page) params.set('page', String(position.page));
    if (position.readingMode) params.set('mode', position.readingMode);
    if (position.readingMode === 'mushaf' && position.mushafEdition) params.set('edition', position.mushafEdition);
    return `/surah/${position.surahId}?${params}`;
}

// Capture this once per navigation, before automatic tracking starts writing.
// Bookmark/marker links override the automatic resume position explicitly.
export function readingTarget(
    surahId: number,
    search: string,
    lastRead: ReadingPosition | null,
): ReadingPosition | null {
    const params = new URLSearchParams(search);
    const ayah = Number(params.get('ayah'));
    if (!Number.isInteger(surahId) || !SURAH_AYAH_COUNTS[surahId]) return null;
    if (!Number.isInteger(ayah) || ayah < 1 || ayah > SURAH_AYAH_COUNTS[surahId]) {
        return lastRead?.surahId === surahId ? lastRead : null;
    }
    const page = Number(params.get('page'));
    const mode = params.get('mode');
    const edition = params.get('edition');
    return {
        surahId,
        ayahId: 0,
        ayahNumber: ayah,
        surahName: '',
        ...(Number.isInteger(page) && page >= 1 && page <= readingPageLimit(mode, edition ?? undefined) && { page }),
        ...(mode &&
            ['normal', 'digital', 'mushaf'].includes(mode) && {
                readingMode: mode as ReadingMode,
            }),
        ...(edition &&
            ['diyanet', 'madina'].includes(edition) && {
                mushafEdition: edition,
            }),
    };
}
