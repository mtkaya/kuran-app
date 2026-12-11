// Arabic font stacks.
//
// Amiri Quran and Scheherazade New Regular are bundled for offline reading.
// Other selectable faces — Amiri, Aref Ruqaa, Noto Nastaliq Urdu,
// Rakkas, Reem Kufi — are fetched from the Google Fonts CDN,
// and KFGQPC Uthmanic Script Hafs from jsDelivr.
//
// A bare `font-family: 'Reem Kufi'` therefore falls back to the browser's
// default when that request fails, and the default has no Arabic glyphs: the
// verse renders as tofu boxes. That is reachable on any offline launch, which
// the app otherwise supports.
//
// Ending every stack with the bundled face makes the worst case the wrong
// style rather than unreadable text. The verse card renderer already does this
// (CARD_ARABIC_FONT in utils/verseCard.ts); this is the same rule for the DOM.

export const BUNDLED_ARABIC_FONT = 'Amiri Quran';
export const DEFAULT_DIGITAL_ARABIC_FONT = 'Scheherazade New';

// The digital reader gets its own optional preference. Legacy custom choices
// survive; only the old default is replaced, without rewriting stored settings.
// An explicit digital Amiri choice remains selectable and survives reloads.
export function digitalArabicFontChoice(preference?: string | null, legacyFont?: string | null): string {
    const chosen = (preference ?? '').trim();
    if (chosen) return chosen;
    const legacy = (legacyFont ?? '').trim();
    return legacy && legacy !== BUNDLED_ARABIC_FONT ? legacy : DEFAULT_DIGITAL_ARABIC_FONT;
}

export function arabicFontStack(font?: string | null): string {
    const chosen = (font ?? '').trim();
    if (!chosen || chosen === BUNDLED_ARABIC_FONT) {
        return `'${BUNDLED_ARABIC_FONT}', serif`;
    }
    return `'${chosen}', '${BUNDLED_ARABIC_FONT}', serif`;
}
