// Saved image-Mushaf pages address the existing image filenames, not printed
// page numbers. Keep that address space stable so old pins never move.
export function imageMushafPageCount(edition: string | undefined): number {
    return edition === 'madina' ? 604 : 606;
}

export function readingPageLimit(mode: unknown, edition: unknown): number {
    return mode === 'mushaf' && edition === 'diyanet' ? 606 : 604;
}
