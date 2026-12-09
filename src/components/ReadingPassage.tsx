import { memo, useEffect, useState } from 'react';
import { Bookmark, FileText, Flag } from 'lucide-react';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { ReadingPassage as Passage, passageRange, sharedTranslationSource } from '../utils/readingPassages';
import { Ayah } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import { getReaderStrings } from '../i18n/readerStrings';
import { getTransliteration, hasCorpus } from '../data/transliteration';

interface Props {
    passage: Passage;
    selectedId: number | null;
    fixedId?: number | null;
    playingId: number | null;
    memorizationMode: boolean;
    drillCursor: string | null;
    showTransliteration: boolean;
    corpusVersion: number;
    bookmarkedIds: ReadonlySet<number>;
    notedIds: ReadonlySet<number>;
    onSelect: (ayah: Ayah) => void;
}

export const ReadingPassage = memo(function ReadingPassage({ passage, selectedId, fixedId, playingId,
    memorizationMode, drillCursor, showTransliteration, corpusVersion: _corpusVersion,
    bookmarkedIds, notedIds, onSelect }: Props) {
    const { currentLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage), labels = getReaderStrings(currentLanguage);
    const [revealed, setRevealed] = useState<ReadonlySet<number>>(new Set());
    useEffect(() => { setRevealed(new Set()); }, [memorizationMode, drillCursor]);
    const hidden = (id: number) => memorizationMode && !revealed.has(id);
    const reveal = (id: number) => setRevealed(previous => new Set([...previous, id]));
    const mealHidden = passage.ayahs.some(ayah => hidden(ayah.id));
    const mealDirection = currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr';

    return <section className="reader-passage" data-passage-range={passageRange(passage)}>
        {passage.ayahs.map(ayah => {
            const transliteration = showTransliteration ? getTransliteration(ayah.surah_id, ayah.ayah_number, currentLanguage) : null;
            return <article key={ayah.id} id={`ayah-${ayah.id}`} data-ayah-id={ayah.id} data-ayah-number={ayah.ayah_number}
                className={`reader-ayah ${selectedId === ayah.id ? 'is-selected' : ''} ${playingId === ayah.id ? 'is-playing' : ''}`}>
                <div className="reader-ayah-meta">
                    <button type="button" className="reader-ayah-select" aria-pressed={selectedId === ayah.id}
                        aria-label={`${ui.verses} ${ayah.ayah_number}`} onClick={() => onSelect(ayah)}>{ayah.ayah_number}</button>
                    {bookmarkedIds.has(ayah.id) && <Bookmark size={15} aria-label={ui.bookmarks} />}
                    {fixedId === ayah.id && <Flag size={15} className="text-primary" aria-label={getReadingCenterStrings(currentLanguage).fixedMarker} />}
                    {notedIds.has(ayah.id) && <FileText size={15} aria-label={ui.notes} />}
                </div>
                <p className={`reader-arabic ${hidden(ayah.id) ? 'reader-concealed' : ''}`} lang="ar" dir="rtl"
                    aria-hidden={hidden(ayah.id)} onClick={() => onSelect(ayah)}>{ayah.text_arabic}</p>
                {hidden(ayah.id) && <button type="button" className="reader-reveal" onClick={() => reveal(ayah.id)}>{ui.tapToReveal} · {ayah.ayah_number}</button>}
                {transliteration && <p className={`reader-transliteration ${hidden(ayah.id) ? 'reader-concealed' : ''}`}
                    aria-hidden={hidden(ayah.id)} dir="auto">{transliteration}</p>}
                {showTransliteration && !transliteration && hasCorpus(currentLanguage) &&
                    <p className="reader-transliteration" dir="auto">{ui.transliterationUnavailable}</p>}
            </article>;
        })}
        <div className={passage.range ? 'reader-shared-meal' : 'reader-single-meal'}>
            {passage.range && <div className="reader-shared-heading">
                <span><bdi dir="ltr">{passageRange(passage)}</bdi> {labels.sharedMeal}</span>
                <a href={sharedTranslationSource(passage.range)} target="_blank" rel="noopener noreferrer">Diyanet İşleri · tr.diyanet</a>
            </div>}
            <p className={`reader-meal ${mealHidden ? 'reader-concealed' : ''}`} lang={currentLanguage} dir={mealDirection}
                aria-hidden={mealHidden}>{passage.ayahs[0].text_meal}</p>
            {mealHidden && passage.range && <button type="button" className="reader-reveal" onClick={() =>
                setRevealed(new Set(passage.ayahs.map(ayah => ayah.id)))}>{ui.tapToReveal} · {passageRange(passage)}</button>}
        </div>
    </section>;
});
