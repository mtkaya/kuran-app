// Local Unicode faces keep digital reading independent of a font CDN.
// Other optional styles retain the bundled Amiri Quran fallback.
export const BUNDLED_ARABIC_FONT = 'Amiri Quran';
export const DEFAULT_DIGITAL_ARABIC_FONT = 'Scheherazade New';
export const UNAVAILABLE_ARABIC_FONT = 'KFGQPC Uthmanic Script Hafs';

export const ARABIC_FONT_OPTIONS = [
    { id: BUNDLED_ARABIC_FONT, labelKey: 'fontAmiri' },
    { id: 'Reem Kufi', labelKey: 'fontKufi' },
    { id: 'Amiri', labelKey: 'fontNesih' },
    { id: DEFAULT_DIGITAL_ARABIC_FONT, labelKey: 'fontSulus' },
    { id: 'Noto Nastaliq Urdu', labelKey: 'fontTalik' },
    { id: 'Aref Ruqaa', labelKey: 'fontRika' },
    { id: 'Rakkas', labelKey: 'fontDivani' },
] as const;

export function resolveArabicFont(font?: string | null): string {
    const chosen = (font ?? '').trim();
    return !chosen || chosen === UNAVAILABLE_ARABIC_FONT ? BUNDLED_ARABIC_FONT : chosen;
}

// Preserve old custom choices without rewriting storage. The new default
// applies only when no explicit digital preference and no old custom face exist.
export function digitalArabicFontChoice(preference?: string | null, legacyFont?: string | null): string {
    const chosen = (preference ?? '').trim();
    if (chosen) return resolveArabicFont(chosen);
    const legacy = (legacyFont ?? '').trim();
    return legacy && legacy !== BUNDLED_ARABIC_FONT ? resolveArabicFont(legacy) : DEFAULT_DIGITAL_ARABIC_FONT;
}

export function arabicFontStack(font?: string | null): string {
    const chosen = resolveArabicFont(font);
    if (chosen === BUNDLED_ARABIC_FONT) return `'${BUNDLED_ARABIC_FONT}', serif`;
    return `'${chosen}', '${BUNDLED_ARABIC_FONT}', serif`;
}
