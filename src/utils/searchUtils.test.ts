import { describe, expect, it } from 'vitest';
import { matchesQuery, normalizeTurkish } from './searchUtils';

describe('Turkish search normalization', () => {
    it.each(['İMAN', 'iman', 'I\u0307MAN', 'i\u0307man'])('matches dotted I in %s', text => {
        expect(matchesQuery(text, 'iman')).toBe(true);
    });

    it('keeps existing accent-insensitive matching', () => {
        expect(normalizeTurkish('IŞIK ÇÖĞÜ ÂÎÛ')).toBe('isik cogu aiu');
        expect(matchesQuery('Çalışma', 'CALISMA')).toBe(true);
    });
});
