import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../context/LanguageContext';
import { getMushafAudioStrings } from './mushafAudio';

describe('Mushaf audio selection explanations', () => {
    it.each(LANGUAGES)('provides every control and page-index warning in $code', ({ code }) => {
        const strings = getMushafAudioStrings(code);
        expect(Object.keys(strings).sort()).toEqual(Object.keys(getMushafAudioStrings('en')).sort());
        for (const value of Object.values(strings)) expect(value.trim().length).toBeGreaterThan(0);
    });
});
