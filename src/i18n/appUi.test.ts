import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../context/LanguageContext';
import { formatNoteDate, getAppUiStrings } from './appUi';
import { getUIStrings } from './strings';

describe('complete interface localizations', () => {
    it.each(LANGUAGES)('has the same non-empty interface keys in $code', ({ code }) => {
        const strings = getAppUiStrings(code);
        expect(Object.keys(strings).sort()).toEqual(Object.keys(getAppUiStrings('en')).sort());
        for (const value of Object.values(strings)) expect(value.trim().length).toBeGreaterThan(0);
        expect(Object.keys(getUIStrings(code)).sort()).toEqual(Object.keys(getUIStrings('en')).sort());
    });
    it.each(LANGUAGES)('formats note dates without Turkish fallbacks in $code', ({ code }) => {
        const now = Date.UTC(2026, 11, 19, 12);
        const date = formatNoteDate(now - 86400000, code, now);
        expect(date.length).toBeGreaterThan(0);
        if (code !== 'tr') expect(date.toLocaleLowerCase()).not.toContain('dün');
        expect(formatNoteDate(now + 86400000, code, now)).toBe(formatNoteDate(now, code, now));
        expect(formatNoteDate(Number.NaN, code, now)).toBe('');
    });
});
