import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { getQuranDataAsync } from '../data/quran';
import { buildReadingPassages, ReadingPassage as Passage } from '../utils/readingPassages';
import { ReadingPassage } from './ReadingPassage';
import { getUIStrings } from '../i18n/strings';

vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
let passage: Passage;
beforeAll(async () => {
    const data = await getQuranDataAsync('tr');
    passage = buildReadingPassages(data[1].ayahs, 'tr').find(item => item.range?.start === 45)!;
});
afterEach(cleanup);
const props = () => ({ passage, selectedId: passage.ayahs[0].id, playingId: null,
    memorizationMode: false, drillCursor: null, showTransliteration: false, corpusVersion: 0,
    bookmarkedIds: new Set<number>(), notedIds: new Set<number>(), onSelect: vi.fn() });

describe('shared-meal rendering', () => {
    it('renders exact Arabic strings with separate anchors and one exact meal', () => {
        const onSelect = vi.fn();
        const { container } = render(<ReadingPassage {...props()} onSelect={onSelect} />);
        expect(screen.getAllByText(passage.ayahs[0].text_meal)).toHaveLength(1);
        expect(screen.getByText('ortak meali', { exact: false })).toHaveTextContent('45–46 ortak meali');
        expect(screen.getByRole('link')).toHaveAttribute('href', 'https://tanzil.net/trans/log/tr.diyanet/2');
        passage.ayahs.forEach(ayah => {
            const article = container.querySelector(`#ayah-${ayah.id}`)!;
            expect(article).toHaveAttribute('data-ayah-number', String(ayah.ayah_number));
            const text = article.querySelector('.reader-arabic');
            expect(text?.textContent).toBe(ayah.text_arabic);
            expect(text).toHaveAttribute('lang', 'ar');
            expect(text).toHaveAttribute('dir', 'rtl');
        });
        fireEvent.click(screen.getByRole('button', { name: `${getUIStrings('tr').verses} 46` }));
        expect(onSelect).toHaveBeenCalledWith(passage.ayahs[1]);
    });

    it('does not leak a hidden shared meal in memorization mode and resets for a new repetition', () => {
        const parameters = { ...props(), memorizationMode: true, drillCursor: '52:1' };
        const { container, rerender } = render(<ReadingPassage {...parameters} />);
        const meal = () => container.querySelector('.reader-meal');
        expect(meal()).toHaveAttribute('aria-hidden', 'true');
        fireEvent.click(screen.getByText(`${getUIStrings('tr').tapToReveal} · 45`));
        expect(meal()).toHaveAttribute('aria-hidden', 'true');
        fireEvent.click(screen.getByText(`${getUIStrings('tr').tapToReveal} · 46`));
        expect(meal()).toHaveAttribute('aria-hidden', 'false');
        rerender(<ReadingPassage {...parameters} drillCursor="52:2" />);
        expect(meal()).toHaveAttribute('aria-hidden', 'true');
    });
});
