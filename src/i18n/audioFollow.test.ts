import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../context/LanguageContext';
import { getAudioFollowStrings } from './audioFollow';

describe('visible audio follow state', () => {
    it.each(LANGUAGES)('provides distinct on/off states and an audio position label in $code', ({ code }) => {
        const labels = getAudioFollowStrings(code);
        expect(Object.keys(labels).sort()).toEqual(['off', 'on', 'position']);
        for (const label of Object.values(labels)) expect(label.trim().length).toBeGreaterThan(0);
        expect(labels.on).not.toBe(labels.off);
    });
});
