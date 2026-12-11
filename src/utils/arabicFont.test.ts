import { describe, it, expect } from 'vitest';
import { arabicFontStack, BUNDLED_ARABIC_FONT, digitalArabicFontChoice } from './arabicFont';
import { readFileSync } from 'node:fs';

describe('arabicFontStack', () => {
    it('resolves the unavailable legacy face directly to the bundled Unicode font', () => {
        expect(arabicFontStack('KFGQPC Uthmanic Script Hafs')).toBe(`'${BUNDLED_ARABIC_FONT}', serif`);
    });
    it('does not declare the two dead CDN font URLs while retaining the bundled face', () => {
        const css = readFileSync('src/index.css', 'utf8');
        expect(css).not.toMatch(/quran-fonts|QCF_BSML/);
        expect(css).toContain("font-family: 'Amiri Quran'");
        expect(css).toContain("url('/fonts/amiri-quran.woff2')");
        expect(readFileSync('public/fonts/amiri-quran.woff2').subarray(0, 4).toString()).toBe('wOF2');
    });
    // Every optional face keeps the bundled Amiri fallback.
    const CDN_FONTS = [
        'Amiri',
        'Aref Ruqaa',
        'Noto Nastaliq Urdu',
        'Rakkas',
        'Reem Kufi',
        'Scheherazade New',
    ];

    it('puts the chosen face first', () => {
        for (const font of CDN_FONTS) {
            expect(arabicFontStack(font).startsWith(`'${font}'`), font).toBe(true);
        }
    });

    it('falls back to the bundled face, never to a bare generic', () => {
        for (const font of CDN_FONTS) {
            expect(arabicFontStack(font), font).toContain(`'${BUNDLED_ARABIC_FONT}'`);
        }
    });

    it('does not repeat the bundled face when it is the choice', () => {
        const stack = arabicFontStack(BUNDLED_ARABIC_FONT);
        expect(stack).toBe(`'${BUNDLED_ARABIC_FONT}', serif`);
        expect(stack.match(/Amiri Quran/g)).toHaveLength(1);
    });

    it('handles a missing or blank setting', () => {
        for (const value of [undefined, null, '', '   ']) {
            expect(arabicFontStack(value), String(value)).toBe(`'${BUNDLED_ARABIC_FONT}', serif`);
        }
    });

    it('ends with a generic family so the stack always resolves', () => {
        expect(arabicFontStack('Reem Kufi').endsWith('serif')).toBe(true);
    });
});

describe('digital reading font without destructive settings migration', () => {
    it.each([undefined, null, '', '   ', 'Amiri Quran'])('replaces only the old default (%s)', legacy => {
        expect(digitalArabicFontChoice(undefined, legacy)).toBe('Scheherazade New');
    });
    it.each(['Amiri', 'Reem Kufi', 'Scheherazade New'])('preserves a legacy custom choice: %s', legacy => {
        expect(digitalArabicFontChoice(undefined, legacy)).toBe(legacy);
    });
    it('honors an explicit digital Amiri choice instead of repeatedly migrating it', () => {
        expect(digitalArabicFontChoice('Amiri Quran', 'Reem Kufi')).toBe('Amiri Quran');
        expect(arabicFontStack(digitalArabicFontChoice())).toBe("'Scheherazade New', 'Amiri Quran', serif");
    });
});
