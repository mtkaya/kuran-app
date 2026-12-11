import { memo, useEffect, useRef } from 'react';
import { Bookmark, ChevronDown, FileText } from 'lucide-react';
import type { Ayah } from '../types';
import type { DigitalPagePassage } from '../utils/digitalReader';
import { passageRange, sharedTranslationSource } from '../utils/readingPassages';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import { getReaderStrings } from '../i18n/readerStrings';

interface Props {
    item: DigitalPagePassage;
    selectedId: number | null;
    playingId: number | null;
    expandedId: number | null;
    inlineMeal: boolean;
    notedIds: ReadonlySet<number>;
    bookmarkedIds: ReadonlySet<number>;
    markerId: number | null;
    onSelect: (ayah: Ayah) => void;
}

export function DigitalMeal({ item }: { item: DigitalPagePassage }) {
    const { currentLanguage } = useLanguage();
    const labels = getReaderStrings(currentLanguage);
    const { passage, surah } = item;
    return <section className="digital-meal" data-translation-range={`${surah.id}:${passageRange(passage)}`}>
        <h3><bdi>{surah.name_turkish} {passageRange(passage)}</bdi>{passage.range && <span>{labels.sharedMeal}</span>}</h3>
        <p className="digital-meal-text" lang={currentLanguage} dir={currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr'}>{passage.ayahs[0].text_meal}</p>
        {passage.range && <a className="digital-source" href={sharedTranslationSource(passage.range)} target="_blank" rel="noopener noreferrer">Diyanet İşleri · tr.diyanet</a>}
    </section>;
}

export const DigitalPassage = memo(function DigitalPassage({ item, selectedId, playingId, expandedId,
    inlineMeal, notedIds, bookmarkedIds, markerId, onSelect }: Props) {
    const { currentLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage), labels = getReaderStrings(currentLanguage);
    const details = useRef<HTMLDetailsElement>(null);
    useEffect(() => {
        // Selection is verse-specific; a shared translation opens once for
        // either member. Other manually opened details are left untouched.
        if (details.current && item.visibleAyahs.some(ayah => ayah.id === expandedId)) details.current.open = true;
    }, [expandedId, inlineMeal, item]);
    const range = passageRange(item.passage);
    return <section className="digital-passage" data-passage-range={`${item.surah.id}:${range}`}>
        {item.visibleAyahs.map(ayah => <article className={`digital-ayah ${selectedId === ayah.id ? 'is-selected' : ''} ${playingId === ayah.id ? 'is-playing' : ''}`}
            id={`digital-ayah-${ayah.id}`} data-ayah-id={ayah.id} key={ayah.id}>
            <button type="button" className="digital-verse-button" dir="rtl" aria-pressed={selectedId === ayah.id}
                aria-labelledby={`digital-text-${ayah.id} digital-reference-${ayah.id}`}
                onClick={() => onSelect(ayah)}>
                <span className="digital-arabic" lang="ar" id={`digital-text-${ayah.id}`}>{ayah.text_arabic}</span>
                <span className={`digital-end ${markerId === ayah.id ? 'is-pinned' : ''}`} aria-hidden="true">{ayah.ayah_number}</span>
                <span className="sr-only" id={`digital-reference-${ayah.id}`}>{item.surah.name_turkish} {ui.verses} {ayah.ayah_number} · {ui.translation}</span>
            </button>
            {(notedIds.has(ayah.id) || bookmarkedIds.has(ayah.id)) && <div className="digital-verse-indicators">
                {notedIds.has(ayah.id) && <FileText size={15} aria-label={ui.notes} />}
                {bookmarkedIds.has(ayah.id) && <Bookmark size={15} aria-label={ui.bookmarks} />}
            </div>}
        </article>)}
        {inlineMeal && <details ref={details} className="digital-inline-meal">
            <summary><ChevronDown size={15} aria-hidden="true" /><span><bdi>{range}</bdi> {item.passage.range ? labels.sharedMeal : ui.translation}</span></summary>
            <DigitalMeal item={item} />
        </details>}
    </section>;
});
