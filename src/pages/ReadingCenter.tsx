import { lazy, Suspense, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
    ArrowUpRight,
    BookOpen,
    Bookmark,
    Clock3,
    CloudDownload,
    FileText,
    Flag,
    Grid3X3,
    Layers,
    List,
    Moon,
    Search,
    Settings,
    Sun,
    Trash2,
    Watch,
} from 'lucide-react';
import { Surah } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { getPrayerStrings } from '../i18n/prayer';
import { getUIStrings } from '../i18n/strings';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { useNotesStore } from '../store/notesStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { matchesQuery } from '../utils/searchUtils';
import { readingHref } from '../utils/readingTarget';
import '../styles/reading-center.css';
import { usePendingChanges } from '../hooks/usePendingChanges';
import { BrandMark } from '../components/BrandMark';

const BackupDialog = lazy(() =>
    import('../components/BackupDialog').then((module) => ({
        default: module.BackupDialog,
    })),
);

export function ReadingCenter({
    surahs,
    onOpenSettings,
}: {
    surahs: Surah[];
    onOpenSettings: () => void;
}) {
    const { currentLanguage } = useLanguage();
    const pendingChanges = usePendingChanges();
    const s = getReadingCenterStrings(currentLanguage),
        ui = getUIStrings(currentLanguage);
    const { lastRead, readingMarker, clearReadingMarker } = useReadingStore();
    const { theme, setTheme, readingMode, setReadingMode } = useSettingsStore();
    const notes = useNotesStore((state) => state.notes);
    const { bookmarks, removeBookmark } = useBookmarkStore();
    const [query, setQuery] = useState('');
    const [grid, setGrid] = useState(false);
    const [allSaved, setAllSaved] = useState(false);
    const [backupOpen, setBackupOpen] = useState(false);
    const filtered = useMemo(
        () =>
            surahs.filter(
                (surah) =>
                    matchesQuery(surah.name_turkish, query.trim()) ||
                    matchesQuery(surah.name_arabic, query.trim()) ||
                    String(surah.id).includes(query.trim()),
            ),
        [surahs, query],
    );
    const saved = useMemo(
        () => [...bookmarks].sort((a, b) => b.timestamp - a.timestamp),
        [bookmarks],
    );
    const name = (id: number, fallback: string) =>
        surahs.find((surah) => surah.id === id)?.name_turkish ?? fallback;
    const locationLabel = (position: NonNullable<typeof lastRead>) =>
        position.page && position.readingMode !== 'normal' ? `${s.page} ${position.page}` : `${s.verse} ${position.ayahNumber}`;
    return (
        <div
            className="reading-center min-h-screen"
            dir={
                currentLanguage === 'ar' || currentLanguage === 'ur'
                    ? 'rtl'
                    : 'ltr'
            }
        >
            <header className="reading-masthead">
                <Link to="/" className="flex items-center gap-3 min-w-0">
                    <span className="reading-logo">
                        <BrandMark size={46} />
                    </span>
                    <span className="font-semibold text-base sm:text-lg truncate">
                        {ui.appTitle}
                    </span>
                </Link>
                <div className="flex gap-2 shrink-0">
                    <Link className="reading-icon" to="/prayer-times" aria-label={getPrayerStrings(currentLanguage).title}><Watch size={21}/></Link>
                    <button
                        className="reading-icon"
                        aria-label={ui.theme}
                        onClick={() =>
                            setTheme(
                                document.documentElement.classList.contains(
                                    'dark',
                                )
                                    ? 'light'
                                    : 'dark',
                            )
                        }
                        aria-pressed={theme === 'dark'}
                    >
                        {theme === 'dark' ? (
                            <Sun size={21} />
                        ) : (
                            <Moon size={21} />
                        )}
                    </button>
                    <button
                        className="reading-icon"
                        aria-label={ui.settings}
                        onClick={onOpenSettings}
                    >
                        <Settings size={21} />
                    </button>
                </div>
            </header>
            <main className="reading-main">
                <div className="reading-intro">
                    <p className="reading-eyebrow">{s.eyebrow}</p>
                    <h1>{s.title}</h1>
                    <p>{s.subtitle}</p>
                </div>
                <section className="reading-positions" aria-label={s.title}>
                    <article className="reading-resume">
                        <div className="reading-orbit" aria-hidden="true">
                            <BookOpen />
                        </div>
                        <p className="flex items-center gap-2 text-xs tracking-widest font-semibold text-[#B8CDE8]">
                            <Clock3 size={16} />
                            {lastRead ? s.lastRead : s.start}
                        </p>
                        <h2>
                            {lastRead
                                ? name(lastRead.surahId, lastRead.surahName)
                                : s.startTitle}
                        </h2>
                        <p className="text-[#C3D2E6] mb-7 relative">
                            {lastRead ? locationLabel(lastRead) : s.startHint}
                        </p>
                        <div className="flex flex-wrap items-center justify-between gap-4 relative">
                            <Link
                                className="reading-resume-link"
                                to={
                                    lastRead
                                        ? readingHref(lastRead)
                                        : '/surah/1'
                                }
                            >
                                {lastRead ? s.resume : s.start}
                                <ArrowUpRight size={20} />
                            </Link>
                            {lastRead && !pendingChanges && (
                                <span className="text-xs text-[#C3D2E6] flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#9ABCE9]" />
                                    {s.autoSaved}
                                </span>
                            )}
                        </div>
                    </article>
                    <article className="reading-marker">
                        <div className="flex items-center justify-between gap-2 mb-5">
                            <span className="reading-marker-icon">
                                <Flag size={21} />
                            </span>
                            {readingMarker && (
                                <button
                                    className="reading-icon"
                                    aria-label={s.removeMarker}
                                    onClick={clearReadingMarker}
                                >
                                    <Trash2 size={18} />
                                </button>
                            )}
                        </div>
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                            {s.fixedMarker}
                        </p>
                        <h2 className="text-xl font-semibold">
                            {readingMarker
                                ? name(
                                      readingMarker.surahId,
                                      readingMarker.surahName,
                                  )
                                : s.noMarker}
                        </h2>
                        {readingMarker && (
                            <p className="text-sm text-muted-foreground mt-1">
                                {locationLabel(readingMarker)}
                            </p>
                        )}
                        <p className="text-sm text-muted-foreground my-4 leading-relaxed">
                            {readingMarker ? s.markerHint : s.noMarkerHint}
                        </p>
                        {readingMarker && (
                            <Link
                                className="font-semibold inline-flex items-center gap-2 min-h-11"
                                to={readingHref(readingMarker)}
                            >
                                {s.goMarker}
                                <ArrowUpRight size={18} />
                            </Link>
                        )}
                    </article>
                </section>
                <nav className="reading-shortcuts" aria-label={s.title}>
                    <Link to="#saved-verses" className="reading-shortcut" onClick={() =>
                        document.getElementById('saved-verses')?.scrollIntoView({ block: 'start' })}>
                        <Bookmark size={22} />
                        <span>
                            <strong>{s.saved}</strong>
                            <small>{bookmarks.length}</small>
                        </span>
                        <ArrowUpRight size={18} />
                    </Link>
                    <Link to="/notes" className="reading-shortcut">
                        <FileText size={22} />
                        <span>
                            <strong>{s.notes}</strong>
                            <small>{notes.length}</small>
                        </span>
                        <ArrowUpRight size={18} />
                    </Link>
                    <button
                        className="reading-shortcut text-start"
                        onClick={() => setBackupOpen(true)}
                    >
                        <CloudDownload size={22} />
                        <span>
                            <strong>{s.backup}</strong>
                            <small>{s.backupHint}</small>
                        </span>
                        <ArrowUpRight size={18} />
                    </button>
                </nav>
                <section
                    className="reading-library"
                    aria-labelledby="surahs-title"
                >
                    <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
                        <div>
                            <h2
                                id="surahs-title"
                                className="text-2xl font-semibold"
                            >
                                {s.chapters}
                                <span className="reading-count">
                                    {surahs.length}
                                </span>
                            </h2>
                            <p className="text-sm text-muted-foreground mt-1">
                                {s.browseHint}
                            </p>
                        </div>
                        <Link to="/search" className="reading-secondary">
                            <Search size={18} />
                            {ui.searchInQuran}
                        </Link>
                    </div>
                    <div className="reading-library-tools">
                        <label className="reading-search">
                            <Search size={19} />
                            <input
                                aria-label={s.search}
                                placeholder={s.search}
                                value={query}
                                onChange={(event) =>
                                    setQuery(event.target.value)
                                }
                            />
                        </label>
                        <div
                            className="reading-segments"
                            role="group"
                            aria-label={ui.mushafMode}
                        >
                            {(['normal', 'digital', 'mushaf'] as const).map(
                                (mode) => (
                                    <button
                                        key={mode}
                                        aria-pressed={readingMode === mode}
                                        onClick={() => setReadingMode(mode)}
                                    >
                                        {s[mode]}
                                    </button>
                                ),
                            )}
                        </div>
                        <div className="flex gap-1">
                            <button
                                className="reading-icon"
                                aria-label={s.list}
                                aria-pressed={!grid}
                                onClick={() => setGrid(false)}
                            >
                                <List size={20} />
                            </button>
                            <button
                                className="reading-icon"
                                aria-label={s.grid}
                                aria-pressed={grid}
                                onClick={() => setGrid(true)}
                            >
                                <Grid3X3 size={19} />
                            </button>
                        </div>
                    </div>
                    <div className="flex flex-wrap gap-2 mt-3 mb-5">
                        <Link to="/juz-list" className="reading-chip">
                            <Layers size={16} />
                            {s.juz}
                        </Link>
                        <Link to="/revelation-order" className="reading-chip">
                            <List size={16} />
                            {s.revelation}
                        </Link>
                    </div>
                    <div
                        className={`reading-surahs ${grid ? 'reading-surahs-grid' : ''}`}
                    >
                        {filtered.map((surah) => (
                            <Link
                                key={surah.id}
                                to={`/surah/${surah.id}`}
                                className="reading-surah"
                            >
                                <span className="reading-surah-number">
                                    {surah.id}
                                </span>
                                <span className="min-w-0">
                                    <strong>{surah.name_turkish}</strong>
                                    <small>
                                        {surah.verse_count} {s.verse}
                                    </small>
                                </span>
                                <span
                                    className="reading-surah-arabic"
                                    lang="ar"
                                    dir="rtl"
                                >
                                    {surah.name_arabic}
                                </span>
                            </Link>
                        ))}
                    </div>
                    {!filtered.length && (
                        <p
                            role="status"
                            className="text-center text-muted-foreground py-12"
                        >
                            {ui.notFound}
                        </p>
                    )}
                </section>
                <section
                    id="saved-verses"
                    className="reading-library scroll-mt-6"
                    aria-labelledby="saved-title"
                >
                    <div className="flex items-center justify-between gap-3 mb-4">
                        <h2 id="saved-title" className="text-xl font-semibold">
                            {s.saved}
                            <span className="reading-count">
                                {bookmarks.length}
                            </span>
                        </h2>
                        {saved.length > 4 && (
                            <button
                                className="reading-secondary"
                                onClick={() => setAllSaved(!allSaved)}
                            >
                                {allSaved ? s.lessSaved : s.allSaved}
                            </button>
                        )}
                    </div>
                    {!saved.length ? (
                        <p className="text-sm text-muted-foreground py-6">
                            {s.noSaved}
                        </p>
                    ) : (
                        <ul className="reading-saved-list">
                            {(allSaved ? saved : saved.slice(0, 4)).map(
                                (mark) => (
                                    <li
                                        key={`${mark.surahId}:${mark.ayahNumber}`}
                                    >
                                        <Link
                                            to={readingHref({
                                                ...mark,
                                                readingMode: 'normal',
                                            })}
                                        >
                                            <Bookmark size={18} />
                                            <span>
                                                <strong>
                                                    {name(
                                                        mark.surahId,
                                                        mark.surahName,
                                                    )}
                                                </strong>
                                                <small>
                                                    {s.verse} {mark.ayahNumber}
                                                </small>
                                            </span>
                                            <ArrowUpRight size={18} />
                                        </Link>
                                        <button
                                            className="reading-icon"
                                            onClick={() =>
                                                removeBookmark(
                                                    mark.surahId,
                                                    mark.ayahId,
                                                )
                                            }
                                            aria-label={`${s.remove}: ${name(mark.surahId, mark.surahName)} ${mark.ayahNumber}`}
                                        >
                                            <Trash2 size={18} />
                                        </button>
                                    </li>
                                ),
                            )}
                        </ul>
                    )}
                </section>
            </main>
            {backupOpen && (
                <Suspense
                    fallback={
                        <div
                            role="status"
                            className="fixed bottom-4 inset-x-4 rounded-xl bg-card p-4 shadow-lg z-50"
                        >
                            {ui.loading}
                        </div>
                    }
                >
                    <BackupDialog onClose={() => setBackupOpen(false)} />
                </Suspense>
            )}
        </div>
    );
}
