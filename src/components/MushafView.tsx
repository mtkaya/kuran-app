import { CSSProperties, Fragment, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, Check, ChevronDown, ChevronLeft, ChevronRight, FileText, Flag, GraduationCap, List, Loader2, Moon, MoreHorizontal, Pause, Play, RotateCcw, Sun, ZoomIn, ZoomOut } from 'lucide-react';
import type { Ayah, Surah } from '../types';
import { PAGE_COUNT } from '../data/pageMapping';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import { getReaderStrings } from '../i18n/readerStrings';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { getDigitalReaderStrings } from '../i18n/digitalReader';
import { useQuranData } from '../hooks/useQuranData';
import { useAudioFollow } from '../hooks/useAudioFollow';
import { useDeviceLayout } from '../hooks/useDeviceLayout';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { useNotesStore } from '../store/notesStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { hasPendingChanges } from '../storage/storage';
import { resolveInitialPage } from '../utils/mushafPosition';
import { digitalPagePassages, validDigitalPage } from '../utils/digitalReader';
import { passageRange } from '../utils/readingPassages';
import { arabicFontStack, digitalArabicFontChoice } from '../utils/arabicFont';
import { DigitalPassage, DigitalMeal } from './DigitalPassage';
import { DigitalPageNavigator } from './DigitalPageNavigator';
import { ReaderDialog } from './ReaderDialog';
import { ReaderAudioOptions } from './ReaderAudioOptions';
import { AudioFollowButton } from './AudioFollowButton';
import { ContentPanel } from './ContentPanel';
import { NoteModal } from './NoteModal';
import '../styles/reader.css';
import '../styles/digital-reader.css';

interface Props {
    surahId: number; initialAyahId?: number; initialPage?: number; followAudioInitially?: boolean;
    onPageChange?: (page: number) => void; onAyahSelect?: (ayah: Ayah) => void;
    onOpenSettings?: () => void; onMemorization?: (ayah: Ayah) => void; onMessage?: (message: string) => void;
}
interface NoteTarget { ayah: Ayah; surah: Surah; id?: string; content: string }

export function MushafView({ surahId, initialAyahId, initialPage, followAudioInitially = true,
    onPageChange, onAyahSelect, onOpenSettings, onMemorization, onMessage }: Props) {
    const { currentLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage), labels = getReaderStrings(currentLanguage);
    const center = getReadingCenterStrings(currentLanguage), s = getDigitalReaderStrings(currentLanguage);
    const direction = currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr';
    const { quranData, isLoading: dataLoading, error, retry } = useQuranData(currentLanguage);
    const { screenWidth, isLandscape } = useDeviceLayout();
    const wide = screenWidth >= 1024 && isLandscape;
    const { arabicFont: legacyArabicFont, digitalArabicFont, arabicFontSize, mealFontSize, theme, setTheme } = useSettingsStore();
    const arabicFont = digitalArabicFontChoice(digitalArabicFont, legacyArabicFont);
    const currentSurahId = useAudioStore(state => state.currentSurahId);
    const currentAyahId = useAudioStore(state => state.currentAyahId);
    const currentAyahNumber = useAudioStore(state => state.currentAyahNumber);
    const isPlaying = useAudioStore(state => state.isPlaying);
    const isLoading = useAudioStore(state => state.isLoading);
    const marker = useReadingStore(state => state.readingMarker);
    const notes = useNotesStore(state => state.notes);
    const bookmarks = useBookmarkStore(state => state.bookmarks);
    const [currentPage, setCurrentPage] = useState(() => {
        const fallback = quranData.find(surah => surah.id === surahId)?.ayahs[0]?.page ?? 1;
        return validDigitalPage(String(initialPage ?? resolveInitialPage(surahId, useReadingStore.getState().lastRead, fallback))) ?? fallback;
    });
    const [selectedId, setSelectedId] = useState<number | null>(initialAyahId ?? null);
    const [expandedId, setExpandedId] = useState<number | null>(null);
    const [panel, setPanel] = useState<'more' | 'tefsir' | null>(null);
    const [navigatorOpen, setNavigatorOpen] = useState(false);
    const [noteTarget, setNoteTarget] = useState<NoteTarget | null>(null);
    const [zoom, setZoom] = useState(1);
    const closePanel = useCallback(() => setPanel(null), []);
    const closeNavigator = useCallback(() => setNavigatorOpen(false), []);
    const scroll = useRef<HTMLElement>(null);
    const translationScroll = useRef<HTMLDivElement>(null);
    const noteContainer = useRef<HTMLDivElement>(null);
    const pinch = useRef(0);
    const swipe = useRef<{ x: number; y: number } | null>(null);
    const suppressClick = useRef(false);
    const gestureTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    useEffect(() => () => { if (gestureTimer.current) clearTimeout(gestureTimer.current); }, []);
    const passages = useMemo(() => digitalPagePassages(quranData, currentPage, currentLanguage), [quranData, currentPage, currentLanguage]);
    const targets = useMemo(() => passages.flatMap(item => item.visibleAyahs.map(ayah => ({ ayah, surah: item.surah }))), [passages]);
    const selected = targets.find(target => target.ayah.id === selectedId) ?? targets[0];
    const title = selected?.surah.name_turkish ?? quranData.find(surah => surah.id === surahId)?.name_turkish ?? center.digital;
    const notedIds = useMemo(() => new Set(notes.map(note => note.ayahId)), [notes]);
    const bookmarkedIds = useMemo(() => new Set(bookmarks.map(bookmark => bookmark.ayahId)), [bookmarks]);
    const markerId = marker?.readingMode === 'digital' && marker.page === currentPage
        ? (marker.ayahId || targets[0]?.ayah.id) ?? null : null;
    const pinned = !!selected && markerId === selected.ayah.id;
    const audioPage = quranData.find(surah => surah.id === currentSurahId)?.ayahs.find(ayah => ayah.ayah_number === currentAyahNumber)?.page ?? null;
    const { isFollowing, setIsFollowing, stopFollowing } = useAudioFollow(audioPage, isPlaying, setCurrentPage, followAudioInitially);
    const selectRef = useRef(onAyahSelect), pageRef = useRef(onPageChange);
    selectRef.current = onAyahSelect; pageRef.current = onPageChange;

    useEffect(() => {
        if (initialPage !== undefined && validDigitalPage(String(initialPage))) setCurrentPage(initialPage);
    }, [initialPage, surahId]);
    useEffect(() => { pageRef.current?.(currentPage); }, [currentPage]);
    useEffect(() => {
        if (!selected || dataLoading || error) return;
        selectRef.current?.(selected.ayah);
        const store = useReadingStore.getState();
        if (store.lastRead?.ayahId === selected.ayah.id && store.lastRead.page === currentPage && store.lastRead.readingMode === 'digital') return;
        store.setLastRead({ surahId: selected.surah.id, ayahId: selected.ayah.id, ayahNumber: selected.ayah.ayah_number,
            surahName: selected.surah.name_turkish, page: currentPage, readingMode: 'digital' });
    }, [selected, currentPage, dataLoading, error]);
    const scrollToAyah = useCallback((id: number) => {
        const element = scroll.current?.querySelector<HTMLElement>(`[data-ayah-id="${id}"]`);
        const container = scroll.current;
        if (container && element) container.scrollTo?.({ top: Math.max(0, element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop - 20), behavior: 'auto' });
    }, []);
    const selectedRef = useRef(selected?.ayah.id);
    selectedRef.current = selected?.ayah.id;
    useLayoutEffect(() => {
        let alive = true;
        if (selectedRef.current) scrollToAyah(selectedRef.current);
        const frame = requestAnimationFrame(() => { if (selectedRef.current) scrollToAyah(selectedRef.current); });
        document.fonts?.ready.then(() => { if (alive && selectedRef.current) scrollToAyah(selectedRef.current); });
        return () => { alive = false; cancelAnimationFrame(frame); };
    }, [currentPage, screenWidth, isLandscape, arabicFont, arabicFontSize, mealFontSize, zoom, scrollToAyah]);
    useEffect(() => {
        if (!isFollowing || !isPlaying || !targets.some(target => target.ayah.id === currentAyahId)) return;
        setSelectedId(currentAyahId);
        const frame = requestAnimationFrame(() => { if (currentAyahId) scrollToAyah(currentAyahId); });
        return () => cancelAnimationFrame(frame);
    }, [isFollowing, isPlaying, currentAyahId, targets, scrollToAyah]);
    useLayoutEffect(() => {
        const container = translationScroll.current;
        const item = passages.find(item => item.visibleAyahs.some(ayah => ayah.id === selected?.ayah.id));
        if (!container || !item) return;
        const element = container.querySelector<HTMLElement>(`[data-translation-range="${item.surah.id}:${passageRange(item.passage)}"]`);
        if (element) container.scrollTo?.({ top: Math.max(0, element.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop), behavior: 'auto' });
    }, [wide, selected?.ayah.id, passages, mealFontSize]);
    useEffect(() => {
        if (!noteTarget) return;
        const frame = requestAnimationFrame(() => noteContainer.current?.querySelector('textarea')?.focus());
        const close = (event: Event) => { event.preventDefault(); setNoteTarget(null); };
        const key = (event: KeyboardEvent) => { if (event.key === 'Escape') close(event); };
        window.addEventListener('kuran-native-back', close); document.addEventListener('keydown', key);
        return () => { cancelAnimationFrame(frame); window.removeEventListener('kuran-native-back', close); document.removeEventListener('keydown', key); };
    }, [noteTarget]);

    const changePage = (page: number) => {
        if (validDigitalPage(String(page)) === null) return;
        stopFollowing(); setExpandedId(null); setSelectedId(null); setCurrentPage(page);
    };
    const select = (ayah: Ayah) => { stopFollowing(); setSelectedId(ayah.id); setExpandedId(ayah.id); };
    const toggleAudio = () => {
        const audio = useAudioStore.getState();
        if (audio.isPlaying) { audio.pause(); return; }
        if (!selected) return;
        setIsFollowing(true);
        if (audio.currentAyahId === selected.ayah.id && audio.currentSurahId === selected.surah.id) audio.resume();
        else audio.play(selected.surah.id, selected.ayah.id, selected.ayah.ayah_number, selected.surah.name_turkish, selected.surah.verse_count);
    };
    const pin = () => {
        if (!selected) return;
        const store = useReadingStore.getState();
        if (pinned) store.clearReadingMarker();
        else store.setReadingMarker({ surahId: selected.surah.id, ayahId: selected.ayah.id,
            ayahNumber: selected.ayah.ayah_number, surahName: selected.surah.name_turkish, page: currentPage, readingMode: 'digital' });
    };
    const openNote = () => {
        if (!selected) return;
        const existing = useNotesStore.getState().getNotesByAyah(selected.ayah.id)[0];
        closePanel(); setNoteTarget({ ...selected, id: existing?.id, content: existing?.content ?? '' });
    };
    const dark = theme === 'dark' || theme === 'system' && document.documentElement.classList.contains('dark');
    const style = { '--digital-arabic-font': arabicFontStack(arabicFont), '--digital-arabic-size': `${arabicFontSize * zoom}px`,
        '--digital-meal-size': `${mealFontSize}px` } as CSSProperties;

    return <div className="reader-theme reader-shell digital-reader" style={style} dir={direction} data-page={currentPage}>
        <header className="reader-header digital-header" dir={direction}>
            <Link to="/" className="reader-icon-button" aria-label={center.title}><ArrowLeft size={22} /></Link>
            <div className="digital-heading"><h1 aria-label={title}><button type="button" onClick={() => setNavigatorOpen(true)} aria-label={s.navigate}>
                <span>{title}</span><small>{center.digital} · {ui.page} <bdi>{currentPage} / {PAGE_COUNT}</bdi><ChevronDown size={13} /></small>
            </button></h1></div>
            <div className="digital-header-actions">
                <button type="button" className="reader-icon-button reader-type-button" onClick={onOpenSettings} aria-label={ui.settings} disabled={!onOpenSettings}>Aa</button>
                <button type="button" className="reader-icon-button" aria-label={dark ? ui.lightMode : ui.darkMode} onClick={() => setTheme(dark ? 'light' : 'dark')}>{dark ? <Sun size={19} /> : <Moon size={19} />}</button>
            </div>
        </header>
        <div className="digital-workspace">
            <main ref={scroll} className="digital-scroll" aria-label={`${center.digital} · ${ui.page} ${currentPage}`}
                onClickCapture={event => { if (suppressClick.current) { event.preventDefault(); event.stopPropagation(); } }}
                onTouchStart={event => {
                    if (gestureTimer.current) clearTimeout(gestureTimer.current);
                    suppressClick.current = false;
                    if (event.touches.length === 1) swipe.current = { x: event.touches[0].clientX, y: event.touches[0].clientY };
                    else {
                        swipe.current = null; suppressClick.current = true;
                        if (event.touches.length === 2) pinch.current = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY);
                    }
                }}
                onTouchMove={event => { if (event.touches.length !== 2) return;
                    const distance = Math.hypot(event.touches[0].clientX - event.touches[1].clientX, event.touches[0].clientY - event.touches[1].clientY);
                    if (pinch.current > 0) { const scale = distance / pinch.current; setZoom(previous => Math.max(.8, Math.min(2, previous * scale))); }
                    pinch.current = distance;
                }} onTouchEnd={event => {
                    const end = event.changedTouches[0];
                    if (swipe.current && end && zoom <= 1 && event.touches.length === 0) {
                        const dx = swipe.current.x - end.clientX, dy = swipe.current.y - end.clientY;
                        if (Math.abs(dx) >= 70 && Math.abs(dx) > Math.abs(dy) * 2) { suppressClick.current = true; changePage(currentPage + (dx > 0 ? 1 : -1)); }
                    }
                    swipe.current = null; pinch.current = 0;
                    if (gestureTimer.current) clearTimeout(gestureTimer.current);
                    gestureTimer.current = setTimeout(() => { suppressClick.current = false; }, 600);
                }} onTouchCancel={() => { swipe.current = null; pinch.current = 0; suppressClick.current = false; }}>
                {dataLoading ? <p className="digital-empty" role="status">{ui.loading}</p> : error ? <div className="digital-empty" role="alert"><p>{ui.pageLoadError}</p><button type="button" className="reader-menu-action" onClick={retry}>{ui.retry}</button></div> : !targets.length ? <p className="digital-empty">{ui.notFound}</p> :
                    <div className="digital-measure">{passages.map((item, index) => <Fragment key={item.passage.ayahs[0].id}>
                        {(index === 0 || passages[index - 1].surah.id !== item.surah.id) && <div className="digital-surah-heading">
                            <p><span>{item.surah.name_turkish}</span><bdi>{targets.filter(target => target.surah.id === item.surah.id)[0]?.ayah.ayah_number}–{targets.filter(target => target.surah.id === item.surah.id).slice(-1)[0]?.ayah.ayah_number} · {ui.verses}</bdi></p>
                            <h2 lang="ar" dir="rtl">{item.surah.name_arabic}</h2>
                        </div>}
                        <DigitalPassage item={item} selectedId={selected?.ayah.id ?? null} expandedId={expandedId}
                            playingId={isPlaying ? currentAyahId : null} inlineMeal={!wide} notedIds={notedIds} bookmarkedIds={bookmarkedIds}
                            markerId={markerId} onSelect={select} />
                    </Fragment>)}</div>}
            </main>
            {wide && <aside className="digital-translation-panel" aria-label={ui.pageTranslation}>
                <h2>{ui.pageTranslation}</h2>
                <div ref={translationScroll} className="digital-meal-scroll">{passages.map(item => <DigitalMeal key={item.passage.ayahs[0].id} item={item} />)}</div>
            </aside>}
        </div>
        <footer className="reader-toolbar" dir={direction}><nav aria-label={labels.controls}>
            <button type="button" className="reader-step" onClick={() => changePage(currentPage - 1)} disabled={currentPage <= 1} aria-label={s.previousPage}><ChevronLeft size={22} /><span>{labels.previous}</span></button>
            <button type="button" onClick={toggleAudio} disabled={(!selected && !isPlaying) || isLoading} aria-label={isPlaying ? ui.pause : ui.playAyah}>
                <span className="reader-play-icon">{isLoading ? <Loader2 size={20} className="animate-spin" /> : isPlaying ? <Pause size={20} /> : <Play size={20} />}</span><span>{isPlaying ? ui.pause : labels.listen}</span>
            </button>
            <button type="button" className="reader-step" onClick={() => changePage(currentPage + 1)} disabled={currentPage >= PAGE_COUNT} aria-label={s.nextPage}><ChevronRight size={22} /><span>{labels.next}</span></button>
            <button type="button" onClick={pin} disabled={!selected} aria-pressed={pinned} aria-label={pinned ? center.removeMarker : center.pinHere}>{pinned ? <Check size={22} /> : <Flag size={22} />}<span>{pinned ? labels.marked : labels.mark}</span></button>
            <button type="button" onClick={() => setPanel('more')} aria-label={labels.more} aria-expanded={panel === 'more'}><MoreHorizontal size={23} /><span>{labels.more}</span></button>
        </nav></footer>
        {panel && <ReaderDialog title={panel === 'tefsir' ? ui.tefsir : labels.more} closeLabel={ui.close} onClose={closePanel}>
            {panel === 'tefsir' ? <ContentPanel embedded currentAyah={selected?.ayah ?? null} surahName={selected?.surah.name_turkish ?? title} /> : <>
                {selected && <p className="digital-action-target"><bdi>{selected.surah.name_turkish} · {selected.ayah.ayah_number}</bdi></p>}
                <button type="button" className="reader-menu-action" onClick={() => { closePanel(); setNavigatorOpen(true); }}><List size={20} />{s.navigate}</button>
                <button type="button" className="reader-menu-action" disabled={!selected} onClick={openNote}><FileText size={20} />{selected && notedIds.has(selected.ayah.id) ? ui.editNote : ui.addNote}</button>
                <button type="button" className="reader-menu-action" disabled={!selected} onClick={() => setPanel('tefsir')}><BookOpen size={20} />{ui.viewTefsir}</button>
                {onMemorization && <button type="button" className="reader-menu-action" disabled={!selected} onClick={() => { if (selected) { closePanel(); onMemorization(selected.ayah); } }}><GraduationCap size={20} />{ui.memorizationDrill}</button>}
                <div className="digital-zoom" role="group" aria-label={s.resetZoom}>
                    <button type="button" className="reader-icon-button" aria-label={s.zoomOut} disabled={zoom <= .8} onClick={() => setZoom(value => Math.max(.8, value - .1))}><ZoomOut size={20} /></button><output>{Math.round(zoom * 100)}%</output>
                    <button type="button" className="reader-icon-button" aria-label={s.zoomIn} disabled={zoom >= 2} onClick={() => setZoom(value => Math.min(2, value + .1))}><ZoomIn size={20} /></button>
                    <button type="button" className="reader-icon-button" aria-label={s.resetZoom} onClick={() => setZoom(1)}><RotateCcw size={20} /></button>
                </div>
                <AudioFollowButton isFollowing={isFollowing} onToggle={() => setIsFollowing(value => !value)} />
                <ReaderAudioOptions />
                <Link className="reader-menu-action" to="/juz-list">{center.juz}</Link><Link className="reader-menu-action" to="/revelation-order">{center.revelation}</Link>
            </>}
        </ReaderDialog>}
        <DigitalPageNavigator isOpen={navigatorOpen} currentPage={currentPage} surahs={quranData} onClose={closeNavigator} onPageChange={changePage} />
        {noteTarget && <div ref={noteContainer}><NoteModal isOpen onClose={() => setNoteTarget(null)} initialContent={noteTarget.content}
            surahName={noteTarget.surah.name_turkish} surahId={noteTarget.surah.id} ayahNumber={noteTarget.ayah.ayah_number} ayahText={noteTarget.ayah.text_arabic}
            onSave={content => {
                const store = useNotesStore.getState();
                if (noteTarget.id) store.updateNote(noteTarget.id, content.trim());
                else store.addNote(noteTarget.surah.id, noteTarget.ayah.id, noteTarget.ayah.ayah_number, noteTarget.surah.name_turkish, content.trim());
                setNoteTarget(null); if (!hasPendingChanges()) onMessage?.(ui.noteSaved);
            }} /></div>}
    </div>;
}
