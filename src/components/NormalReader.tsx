import { CSSProperties, memo, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowLeft, Bookmark, BookOpen, Check, ChevronLeft, ChevronRight, Copy, FileText, Flag, GraduationCap, List, Loader2, MoreHorizontal, Pause, Play, Search, Share2, Square } from 'lucide-react';
import { Ayah, Surah } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { useDeviceLayout } from '../hooks/useDeviceLayout';
import { getUIStrings } from '../i18n/strings';
import { getReaderStrings } from '../i18n/readerStrings';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { buildReadingPassages, copyPassageText, passageCardAyah, passageRange } from '../utils/readingPassages';
import { resolveInitialAyah } from '../utils/mushafPosition';
import { readingHref } from '../utils/readingTarget';
import { arabicFontStack, digitalArabicFontChoice } from '../utils/arabicFont';
import { normalizeText } from '../utils/searchUtils';
import { useSettingsStore } from '../store/settingsStore';
import { useReadingStore } from '../store/readingStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { useNotesStore } from '../store/notesStore';
import { useAudioStore } from '../store/audioStore';
import { useContentStore } from '../store/contentStore';
import { hasPendingChanges } from '../storage/storage';
import { ReadingPassage } from './ReadingPassage';
import { ReaderDialog } from './ReaderDialog';
import { NoteModal } from './NoteModal';
import { VerseCardSheet } from './VerseCardSheet';
import { ContentPanel } from './ContentPanel';
import { AudioFollowButton } from './AudioFollowButton';
import '../styles/reader.css';

interface Props {
    surah: Surah;
    surahs: Surah[];
    corpusVersion: number;
    followAudioInitially?: boolean;
    onSelect: (ayah: Ayah) => void;
    onSettings: () => void;
    onMemorization: () => void;
    onMessage: (message: string) => void;
}

export function resolveReaderTarget(surah: Surah, search: string, hash: string): Ayah {
    const query = new URLSearchParams(search).get('ayah');
    const requestedNumber = query && /^\d+$/.test(query) ? Number(query) : 0;
    const hashMatch = hash.match(/^#ayah-(\d+)$/);
    const requested = surah.ayahs.find(ayah => ayah.ayah_number === requestedNumber) ??
        (hashMatch ? surah.ayahs.find(ayah => ayah.id === Number(hashMatch[1])) : undefined);
    const saved = resolveInitialAyah(surah.id, useReadingStore.getState().lastRead);
    return requested ?? surah.ayahs.find(ayah => ayah.ayah_number === saved) ?? surah.ayahs[0];
}

export const NormalReader = memo(function NormalReader({ surah, surahs, corpusVersion, followAudioInitially, onSelect,
    onSettings, onMemorization, onMessage }: Props) {
    const location = useLocation();
    const { currentLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage), labels = getReaderStrings(currentLanguage);
    const center = getReadingCenterStrings(currentLanguage);
    const { screenWidth, isLandscape } = useDeviceLayout();
    const wide = screenWidth >= 1024 && isLandscape;
    const direction = currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr';
    const arabicFontSize = useSettingsStore(state => state.arabicFontSize);
    const mealFontSize = useSettingsStore(state => state.mealFontSize);
    const arabicFont = useSettingsStore(state => digitalArabicFontChoice(state.digitalArabicFont, state.arabicFont));
    const showTransliteration = useSettingsStore(state => state.showTransliteration);
    const memorizationMode = useSettingsStore(state => state.memorizationMode);
    const bookmarks = useBookmarkStore(state => state.bookmarks);
    const readingMarker = useReadingStore(state => state.readingMarker);
    const notes = useNotesStore(state => state.notes);
    const currentAyahId = useAudioStore(state => state.currentAyahId);
    const currentSurahId = useAudioStore(state => state.currentSurahId);
    const isPlaying = useAudioStore(state => state.isPlaying);
    const isLoading = useAudioStore(state => state.isLoading);
    const memorization = useAudioStore(state => state.memorization);
    const memorizationRepeat = useAudioStore(state => state.memorizationRepeat);
    const [selectedId, setSelectedId] = useState(() => resolveReaderTarget(surah, location.search, location.hash).id);
    const initialFollowing = followAudioInitially ?? (!new URLSearchParams(location.search).has('ayah') && !location.hash);
    const [isFollowing, setIsFollowing] = useState(initialFollowing);
    const selectedRef = useRef(selectedId);
    const [panel, setPanel] = useState<'more' | 'contents' | 'tefsir' | null>(null);
    const [query, setQuery] = useState('');
    const [noteAyah, setNoteAyah] = useState<Ayah | null>(null);
    const [card, setCard] = useState<{ ayah: Ayah; reference: string; text: string } | null>(null);
    const scroll = useRef<HTMLElement>(null);
    const restoring = useRef(true);
    const fontAnchor = useRef<number | null>(null);
    const navigating = useRef(false);
    const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const closePanel = useCallback(() => setPanel(null), []);
    const selected = surah.ayahs.find(ayah => ayah.id === selectedId) ?? surah.ayahs[0];
    const passages = useMemo(() => buildReadingPassages(surah.ayahs, currentLanguage), [surah, currentLanguage]);
    const selectedPassage = passages.find(passage => passage.ayahs.some(ayah => ayah.id === selected.id))!;
    const bookmarkedIds = useMemo(() => new Set(bookmarks.filter(item => item.surahId === surah.id).map(item => item.ayahId)), [bookmarks, surah.id]);
    const notedIds = useMemo(() => new Set(notes.filter(item => item.surahId === surah.id).map(item => item.ayahId)), [notes, surah.id]);

    const saveAutomaticPosition = useCallback((ayah: Ayah) => {
        const state = useReadingStore.getState();
        if (state.lastRead?.surahId === surah.id && state.lastRead.ayahId === ayah.id) return;
        state.setLastRead({ surahId: surah.id, ayahId: ayah.id, ayahNumber: ayah.ayah_number, surahName: surah.name_turkish, readingMode: 'normal' });
    }, [surah]);

    const select = useCallback((ayah: Ayah) => {
        selectedRef.current = ayah.id;
        setSelectedId(ayah.id);
        onSelect(ayah);
    }, [onSelect]);

    const releaseNavigation = useCallback(() => {
        if (settleTimer.current) clearTimeout(settleTimer.current);
        settleTimer.current = null;
        navigating.current = false;
        restoring.current = false;
    }, []);
    const scheduleRelease = useCallback(() => {
        if (settleTimer.current) clearTimeout(settleTimer.current);
        settleTimer.current = setTimeout(releaseNavigation, 160);
    }, [releaseNavigation]);
    useEffect(() => {
        const root = scroll.current;
        const onScroll = () => { if (navigating.current) scheduleRelease(); };
        root?.addEventListener('scroll', onScroll, { passive: true });
        return () => { root?.removeEventListener('scroll', onScroll); releaseNavigation(); };
    }, [scheduleRelease, releaseNavigation]);
    const manualScroll = () => { fontAnchor.current = null; releaseNavigation(); setIsFollowing(false); };

    const goToAyah = useCallback((ayah: Ayah, smooth = true) => {
        navigating.current = true;
        restoring.current = true;
        select(ayah);
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        document.getElementById(`ayah-${ayah.id}`)?.scrollIntoView({ block: 'start', behavior: smooth && !reduced ? 'smooth' : 'auto' });
        saveAutomaticPosition(ayah);
        scheduleRelease();
    }, [select, saveAutomaticPosition, scheduleRelease]);

    // A width/font change reflows every preceding ayah. Keeping the old pixel
    // scroll offset would silently jump to a different ayah on rotation.
    useLayoutEffect(() => {
        const target = surah.ayahs.find(ayah => ayah.id === selectedRef.current);
        if (!target) return;
        restoring.current = true;
        goToAyah(target, false);
        let secondFrame = 0;
        const firstFrame = requestAnimationFrame(() => {
            secondFrame = requestAnimationFrame(() => { if (!navigating.current) restoring.current = false; });
        });
        return () => { cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); };
    }, [screenWidth, isLandscape, arabicFontSize, mealFontSize, arabicFont, showTransliteration, memorizationMode, corpusVersion, surah, goToAyah]);

    // A local font can still arrive after the first layout on a slow device.
    // Keep the entry ayah anchored through that reflow, unless the user scrolls
    // or navigates elsewhere. Ignore late promises after unmount/font changes.
    useLayoutEffect(() => {
        if (!document.fonts?.load) return;
        const target = surah.ayahs.find(ayah => ayah.id === selectedRef.current);
        if (!target) return;
        let active = true;
        fontAnchor.current = target.id;
        const settle = () => {
            if (!active || fontAnchor.current !== target.id) return;
            fontAnchor.current = null;
            if (selectedRef.current === target.id) goToAyah(target, false);
        };
        document.fonts.load(`${arabicFontSize}px ${JSON.stringify(arabicFont)}`, target.text_arabic).then(settle, settle);
        return () => { active = false; if (fontAnchor.current === target.id) fontAnchor.current = null; };
    }, [arabicFont, arabicFontSize, surah, goToAyah]);

    // Resolve deep links after the lazy data and DOM have mounted. Every
    // original ayah keeps its own target, including members of shared meals.
    useEffect(() => {
        const target = resolveReaderTarget(surah, location.search, location.hash);
        restoring.current = true;
        select(target);
        let secondFrame = 0;
        const firstFrame = requestAnimationFrame(() => {
            goToAyah(target, false);
            secondFrame = requestAnimationFrame(() => { if (!navigating.current) restoring.current = false; });
        });
        return () => { cancelAnimationFrame(firstFrame); cancelAnimationFrame(secondFrame); };
    }, [surah, location.search, location.hash, goToAyah, select]);

    useEffect(() => {
        const root = scroll.current;
        if (!root) return;
        const visible = new Map<number, Element>();
        const observer = new IntersectionObserver(entries => {
            for (const entry of entries) {
                const id = Number((entry.target as HTMLElement).dataset.ayahId);
                if (entry.isIntersecting) visible.set(id, entry.target);
                else visible.delete(id);
            }
            if (restoring.current || fontAnchor.current !== null) return;
            const id = [...visible.entries()].sort((a, b) => a[1].getBoundingClientRect().top - b[1].getBoundingClientRect().top)[0]?.[0];
            const ayah = surah.ayahs.find(item => item.id === id);
            if (ayah) { select(ayah); saveAutomaticPosition(ayah); }
        }, { root, threshold: 0, rootMargin: '0px 0px -55% 0px' });
        root.querySelectorAll('[data-ayah-id]').forEach(element => observer.observe(element));
        return () => observer.disconnect();
    }, [surah, select, saveAutomaticPosition, passages]);

    useEffect(() => {
        if (!isFollowing || !isPlaying || currentSurahId !== surah.id) return;
        const ayah = surah.ayahs.find(item => item.id === currentAyahId);
        if (ayah) goToAyah(ayah);
    }, [currentAyahId, currentSurahId, isPlaying, isFollowing, surah, goToAyah]);

    useEffect(() => { setIsFollowing(initialFollowing); }, [location.key, initialFollowing]);

    useEffect(() => { if (wide) setPanel(value => value === 'contents' ? null : value); }, [wide]);

    const step = (offset: number) => {
        const next = surah.ayahs.find(ayah => ayah.ayah_number === selected.ayah_number + offset);
        if (!next) return;
        goToAyah(next);
        if (isPlaying && currentSurahId === surah.id) {
            setIsFollowing(true);
            useAudioStore.getState().play(surah.id, next.id, next.ayah_number, surah.name_turkish, surah.verse_count);
        }
    };
    const toggleAudio = () => {
        setIsFollowing(true);
        const audio = useAudioStore.getState();
        if (audio.currentSurahId === surah.id && audio.currentAyahId === selected.id) {
            if (audio.isPlaying) audio.pause(); else audio.resume();
        } else audio.play(surah.id, selected.id, selected.ayah_number, surah.name_turkish, surah.verse_count);
    };
    const toggleBookmark = () => useBookmarkStore.getState().toggleBookmark({ surahId: surah.id, ayahId: selected.id,
        ayahNumber: selected.ayah_number, surahName: surah.name_turkish });
    const fixed = readingMarker?.surahId === surah.id && readingMarker.readingMode === 'normal' ? readingMarker.ayahId : null;
    const marked = fixed === selected.id;
    const toggleMarker = () => {
        const state = useReadingStore.getState();
        if (marked) state.clearReadingMarker();
        else state.setReadingMarker({ surahId: surah.id, ayahId: selected.id, ayahNumber: selected.ayah_number,
            surahName: surah.name_turkish, readingMode: 'normal' });
    };
    const copy = async (text = copyPassageText(selectedPassage, surah.name_turkish)) => {
        try { await navigator.clipboard.writeText(text); onMessage(ui.copied); }
        catch { onMessage(labels.copyFailed); }
    };
    const filteredSurahs = surahs.filter(item => {
        const normalized = normalizeText(query);
        return normalizeText(item.name_turkish).includes(normalized) ||
            item.name_arabic.includes(query) || String(item.id) === query;
    });
    const contents = <div className="reader-contents" dir={direction}>
        <label className="reader-surah-search"><Search size={18} aria-hidden="true" />
            <input type="search" aria-label={ui.searchPlaceholder} placeholder={ui.searchPlaceholder} value={query} onChange={event => setQuery(event.target.value)} />
        </label>
        <nav aria-label={labels.contents} className="reader-surah-list">
            {filteredSurahs.map(item => <Link key={item.id} to={`/surah/${item.id}`} onClick={closePanel}
                aria-current={item.id === surah.id ? 'page' : undefined}>
                <span>{item.name_turkish}</span><span>{item.verse_count}</span>
            </Link>)}
            {!filteredSurahs.length && <p className="reader-empty">{ui.notFound}</p>}
        </nav>
        <div className="reader-bookmark-link">
            {readingMarker && <Link to={readingHref(readingMarker)} onClick={closePanel}>
                <Flag size={18} /><span>{center.fixedMarker}: {readingMarker.surahName} · {readingMarker.ayahNumber}</span>
            </Link>}
            <Link to="/" onClick={closePanel}><BookOpen size={18} /><span>{center.title}</span></Link>
        </div>
    </div>;
    const playingSelected = isPlaying && currentSurahId === surah.id && currentAyahId === selected.id;
    const style = { '--reader-arabic-size': `${arabicFontSize}px`, '--reader-meal-size': `${mealFontSize}px`,
        '--reader-arabic-font': arabicFontStack(arabicFont) } as CSSProperties;

    return <div className="reader-shell" style={style}>
        <header className="reader-header" dir={direction}>
            <Link to="/" className="reader-icon-button" aria-label={ui.appTitle}><ArrowLeft size={23} /></Link>
            <div className="reader-heading"><h1>{surah.name_turkish}</h1><p><bdi>{selected.ayah_number} / {surah.verse_count}</bdi></p></div>
            <div className="reader-header-actions">
                <button type="button" className="reader-icon-button reader-contents-toggle" aria-label={labels.contents}
                    aria-expanded={wide || panel === 'contents'} onClick={() => setPanel('contents')}><List size={22} /><span>{labels.contents}</span></button>
                <button type="button" className="reader-icon-button reader-type-button" aria-label={ui.settings} onClick={onSettings}>Aa</button>
            </div>
        </header>
        <div className="reader-workspace">
            {wide && <aside className="reader-sidebar">{contents}</aside>}
            <div className="reader-column">
                <main ref={scroll} className="reader-scroll" aria-label={surah.name_turkish}
                    onWheel={manualScroll} onTouchStart={manualScroll}
                    onKeyDown={event => { if (['PageUp', 'PageDown', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) manualScroll(); }}>
                    <div className="reader-measure">
                        {passages.map(passage => <ReadingPassage key={passage.ayahs[0].id} passage={passage}
                            selectedId={passage.ayahs.some(ayah => ayah.id === selectedId) ? selectedId : null}
                            fixedId={passage.ayahs.some(ayah => ayah.id === fixed) ? fixed : null}
                            playingId={isPlaying && passage.ayahs.some(ayah => ayah.id === currentAyahId) ? currentAyahId : null}
                            memorizationMode={memorizationMode} showTransliteration={showTransliteration} corpusVersion={corpusVersion}
                            drillCursor={memorization && passage.ayahs.some(ayah => ayah.id === currentAyahId) ? `${currentAyahId}:${memorizationRepeat}` : null}
                            bookmarkedIds={bookmarkedIds} notedIds={notedIds} onSelect={select} />)}
                    </div>
                </main>
                <footer className="reader-toolbar" dir={direction}>
                    <nav aria-label={labels.controls}>
                        <button type="button" className="reader-step" onClick={() => step(-1)} disabled={selected.ayah_number === 1} aria-label={ui.prevAyah}><ChevronLeft size={22} /><span>{labels.previous}</span></button>
                        <button type="button" onClick={toggleAudio} disabled={isLoading && currentSurahId === surah.id} aria-label={playingSelected ? ui.pause : ui.playAyah}>
                            <span className="reader-play-icon">{isLoading && currentAyahId === selected.id ? <Loader2 size={21} className="animate-spin" /> : playingSelected ? <Pause size={21} /> : <Play size={21} />}</span>
                            <span>{playingSelected ? ui.pause : labels.listen}</span>
                        </button>
                        <button type="button" className="reader-step" onClick={() => step(1)} disabled={selected.ayah_number === surah.verse_count} aria-label={ui.nextAyah}><ChevronRight size={22} /><span>{labels.next}</span></button>
                        <button type="button" onClick={toggleMarker} aria-pressed={marked} aria-label={marked ? center.removeMarker : center.pinHere}>
                            {marked ? <Check size={22} /> : <Flag size={22} />}<span>{marked ? labels.marked : labels.mark}</span>
                        </button>
                        <button type="button" onClick={() => setPanel('more')} aria-expanded={panel === 'more'} aria-label={labels.more}><MoreHorizontal size={24} /><span>{labels.more}</span></button>
                    </nav>
                </footer>
            </div>
        </div>
        {panel && <ReaderDialog title={panel === 'contents' ? labels.contents : panel === 'tefsir' ? ui.tefsir : `${labels.more} · ${surah.name_turkish} ${selected.ayah_number}`}
            closeLabel={ui.close} onClose={closePanel} contents={panel === 'contents'}>
            {panel === 'contents' ? contents : panel === 'tefsir' ? <>
                <button type="button" className="reader-menu-action" onClick={() => setPanel('more')}><ArrowLeft size={20} />{labels.more}</button>
                <ContentPanel embedded currentAyah={selected} surahName={surah.name_turkish} />
            </> : <>
                <div className="reader-more-actions">
                    <Link className="reader-menu-action" to="/"><BookOpen size={20} />{center.title}</Link>
                    <button type="button" className="reader-menu-action" onClick={toggleBookmark}><Bookmark size={20} />{bookmarkedIds.has(selected.id) ? ui.removeBookmark : ui.addBookmark}</button>
                    <button type="button" className="reader-menu-action" onClick={() => { setNoteAyah(selected); closePanel(); }}><FileText size={20} />{notedIds.has(selected.id) ? ui.editNote : ui.addNote}</button>
                    <button type="button" className="reader-menu-action" aria-label={`${ui.copyVerse} · ${passageRange(selectedPassage)}`} onClick={() => { void copy(); }}><Copy size={20} />{ui.copyVerse}<bdi>{passageRange(selectedPassage)}</bdi></button>
                    <button type="button" className="reader-menu-action" aria-label={`${ui.verseCard} · ${passageRange(selectedPassage)}`} onClick={() => { setCard({ ayah: passageCardAyah(selectedPassage), reference: `${surah.name_turkish} ${surah.id}:${passageRange(selectedPassage)}`, text: copyPassageText(selectedPassage, surah.name_turkish) }); closePanel(); }}><Share2 size={20} />{ui.verseCard}<bdi>{passageRange(selectedPassage)}</bdi></button>
                    <button type="button" className="reader-menu-action" onClick={() => { useContentStore.getState().setActiveTab('tefsir'); setPanel('tefsir'); }}><Bookmark size={20} />{ui.viewTefsir}</button>
                    <button type="button" className="reader-menu-action" onClick={() => { closePanel(); onMemorization(); }}><GraduationCap size={20} />{ui.memorizationDrill}</button>
                </div>
                <AudioFollowButton isFollowing={isFollowing} onToggle={() => setIsFollowing(value => !value)} />
                <ReaderAudioOptions />
            </>}
        </ReaderDialog>}
        <NoteModal isOpen={!!noteAyah} onClose={() => setNoteAyah(null)} surahName={surah.name_turkish}
            surahId={surah.id} ayahNumber={noteAyah?.ayah_number ?? 1} ayahText={noteAyah?.text_arabic ?? ''}
            initialContent={notes.find(note => note.ayahId === noteAyah?.id)?.content ?? ''}
            onSave={content => {
                if (!noteAyah) return;
                const state = useNotesStore.getState(), existing = state.notes.find(note => note.ayahId === noteAyah.id);
                if (existing) state.updateNote(existing.id, content.trim());
                else state.addNote(surah.id, noteAyah.id, noteAyah.ayah_number, surah.name_turkish, content.trim());
                setNoteAyah(null);
                if (!hasPendingChanges()) onMessage(ui.noteSaved);
            }} />
        <VerseCardSheet isOpen={!!card} onClose={() => setCard(null)} ayah={card?.ayah ?? null}
            referenceOverride={card?.reference} preserveText surahName={surah.name_turkish} onCopyText={() => { if (card) void copy(card.text); }} />
    </div>;
});

function ReaderAudioOptions() {
    const audio = useAudioStore();
    const { currentLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage), labels = getReaderStrings(currentLanguage);
    if (!audio.surahName) return null;
    const time = (seconds: number) => {
        const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
        return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
    };
    return <section className="reader-audio-options" aria-label={ui.play}>
        <p>{audio.surahName} · {ui.verses} {audio.currentAyahNumber}</p>
        <input type="range" min={0} max={100} value={audio.progress} disabled={!audio.duration}
            aria-label={`${audio.surahName} ${ui.play}`} onChange={event => audio.seekTo(Number(event.target.value))} />
        <p className="reader-audio-times"><span>{time(audio.currentTime)}</span><span>{time(audio.duration)}</span></p>
        <label>{ui.playbackSpeed}<select value={audio.playbackRate} onChange={event => audio.setPlaybackRate(Number(event.target.value))}>
            {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
        </select></label>
        {audio.memorization ? <button type="button" className="reader-menu-action" onClick={audio.stopMemorization}><Square size={18} />{ui.drillStop} · {audio.memorizationRepeat}/{audio.memorization.repeatCount}</button> :
            <label>{ui.repeatNone}<select value={audio.repeatMode} onChange={event => audio.setRepeatMode(event.target.value as 'none' | 'ayah' | 'surah')}>
                <option value="none">{ui.repeatNone}</option><option value="ayah">{ui.repeatAyah}</option><option value="surah">{ui.repeatSurah}</option>
            </select></label>}
        <button type="button" className="reader-menu-action" onClick={audio.stop}><Square size={18} />{labels.stopAudio}</button>
    </section>;
}
