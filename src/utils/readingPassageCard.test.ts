import { beforeAll, describe, expect, it } from 'vitest';
import { getQuranDataAsync } from '../data/quran';
import { buildReadingPassages, passageCardAyah, passageRange, ReadingPassage } from './readingPassages';
import { CARD_BACKGROUNDS, CARD_FORMATS, drawVerseCard } from './verseCard';

let passages: ReadingPassage[];
beforeAll(async () => {
    passages = (await getQuranDataAsync('tr')).flatMap(surah =>
        buildReadingPassages(surah.ayahs, 'tr').filter(passage => passage.range));
});
const words = (text: string) => text.split(/\s+/).filter(Boolean).join(' ');

describe('complete shared-passage cards', () => {
    it.each(CARD_FORMATS)('keeps every source word within the $id card, including the longest ranges', format => {
        for (const passage of passages) {
            const calls: { text: string; y: number; arabic: boolean }[] = [];
            const ctx = {
                font: '', fillStyle: '', strokeStyle: '', globalAlpha: 1, direction: 'ltr', textAlign: 'start',
                save() {}, restore() {},
                measureText(text: string) { return { width: text.length * parseFloat(this.font) * 0.55 }; },
                fillText(text: string, _x: number, y: number) { calls.push({ text, y, arabic: this.font.includes('Amiri Quran') }); },
                beginPath() {}, moveTo() {}, lineTo() {}, stroke() {},
            };
            const canvas = { width: 0, height: 0, getContext: () => ctx } as unknown as HTMLCanvasElement;
            const original = passageCardAyah(passage);
            const reference = `ref:${passageRange(passage)}`;
            drawVerseCard(canvas, { arabic: original.text_arabic, translation: original.text_meal,
                reference, background: { ...CARD_BACKGROUNDS[0], paint() {} }, format,
                showFrame: false, showSignature: false, showTranslation: true, preserveText: true });
            expect(words(calls.filter(call => call.arabic).map(call => call.text).join(' '))).toBe(words(original.text_arabic));
            expect(words(calls.filter(call => !call.arabic && call.text !== reference).map(call => call.text).join(' '))).toBe(words(original.text_meal));
            for (const call of calls) {
                expect(call.y).toBeGreaterThan(0);
                expect(call.y).toBeLessThan(format.height);
            }
            const content = calls.filter(call => call.text !== reference);
            const last = content[content.length - 1];
            expect(last.y).toBeLessThan(calls.find(call => call.text === reference)!.y - 20);
        }
    });
});
