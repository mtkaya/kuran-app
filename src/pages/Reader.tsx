import { useParams, Link, useLocation } from 'react-router-dom';
import { useQuranData } from '../hooks/useQuranData';
import { AyahView } from '../components/AyahView';
import { MushafView } from '../components/MushafView';
import { MushafImageView } from '../components/MushafImageView';
import { resolveInitialAyah } from '../utils/mushafPosition';
import { readingTarget } from '../utils/readingTarget';
import { getPageForAyah } from '../data/pageMapping';
import { MemorizationPanel } from '../components/MemorizationPanel';
import { ensureTransliteration } from '../data/transliteration';
import { ContentPanel } from '../components/ContentPanel';
import { ArrowLeft, Settings, GraduationCap } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { useMemo, useState, useEffect, useRef, useCallback } from 'react';
import { getUIStrings } from '../i18n/strings';
import { useReadingStore } from '../store/readingStore';
import { useAudioStore } from '../store/audioStore';
import { useSettingsStore } from '../store/settingsStore';
import { SettingsPanel } from '../components/SettingsPanel';
import { Toast, useToast } from '../components/Toast';
import { Ayah } from '../types';

export default function Reader() {
    const { id } = useParams();
    const location = useLocation();
    const entryPosition = useMemo(() => readingTarget(Number(id), location.search, useReadingStore.getState().lastRead), [id, location.key, location.search]);
    const { currentLanguage } = useLanguage();
    const { lastRead, setLastRead } = useReadingStore();
    const { currentAyahId, currentAyahNumber, isPlaying, memorization, cleanup } = useAudioStore();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isMemorizationOpen, setIsMemorizationOpen] = useState(false);
    // Bumped when the transliteration corpus finishes loading, so the ayah
    // rows re-read it
    const [, setCorpusVersion] = useState(0);
    const [selectedAyah, setSelectedAyah] = useState<Ayah | null>(null);
    const { toast, showToast, hideToast } = useToast();
    const observerRef = useRef<IntersectionObserver | null>(null);
    const { readingMode, showTransliteration } = useSettingsStore();

    const { quranData, isLoading: isQuranLoading, error: quranError, retry: retryQuranLoad } = useQuranData(currentLanguage);
    const ui = useMemo(() => getUIStrings(currentLanguage), [currentLanguage]);
    const surah = quranData.find(s => s.id === Number(id));

    // Track visible ayah for lastRead - must be before any conditional returns
    const handleAyahVisible = useCallback((ayah: { id: number; ayah_number: number }) => {
        if (surah) {
            setLastRead({
                surahId: surah.id,
                ayahId: ayah.id,
                ayahNumber: ayah.ayah_number,
                surahName: surah.name_turkish,
                readingMode: 'normal',
            });
        }
    }, [surah, setLastRead]);

    // Setup IntersectionObserver for tracking reading position
    useEffect(() => {
        if (!surah || readingMode !== 'normal') return;

        observerRef.current = new IntersectionObserver(
            (entries) => {
                entries.forEach((entry) => {
                    if (entry.isIntersecting) {
                        const ayahId = Number(entry.target.getAttribute('data-ayah-id'));
                        const ayahNumber = Number(entry.target.getAttribute('data-ayah-number'));
                        if (ayahId && ayahNumber) {
                            handleAyahVisible({ id: ayahId, ayah_number: ayahNumber });
                        }
                    }
                });
            },
            { threshold: 0.5, rootMargin: '-100px 0px -50% 0px' }
        );

        // Observe all ayah elements
        const ayahElements = document.querySelectorAll('[data-ayah-id]');
        ayahElements.forEach(el => observerRef.current?.observe(el));

        return () => {
            observerRef.current?.disconnect();
        };
    }, [surah, handleAyahVisible, readingMode]);

    useEffect(() => {
        const query = new URLSearchParams(location.search);
        if (query.has('mode') && entryPosition?.readingMode) useSettingsStore.getState().setReadingMode(entryPosition.readingMode);
        if (query.has('edition') && entryPosition?.mushafEdition) useSettingsStore.getState().setMushafEdition(entryPosition.mushafEdition);
    }, [entryPosition, location.search]);

    // Wait for actual rows; a fixed timeout on mount loses cold-load links.
    useEffect(() => {
        if (!surah || readingMode !== 'normal') return;
        const hash = location.hash;
        const target = /^#ayah-\d+$/.test(hash) ? hash.slice(1)
            : `ayah-${surah.ayahs.find(ayah => ayah.ayah_number === entryPosition?.ayahNumber)?.id ?? surah.ayahs[0]?.id}`;
        const frame = requestAnimationFrame(() => document.getElementById(target)?.scrollIntoView({ block: 'center' }));
        return () => cancelAnimationFrame(frame);
    }, [surah, readingMode, location.key, location.hash, entryPosition]);

    // Auto-scroll to playing ayah
    useEffect(() => {
        if (isPlaying && currentAyahId) {
            const element = document.getElementById(`ayah-${currentAyahId}`);
            if (element) {
                element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
        }
    }, [currentAyahId, isPlaying]);

    // Cleanup audio when leaving page
    useEffect(() => {
        return () => {
            // Don't cleanup if navigating - let the audio continue
        };
    }, [cleanup]);

    // Pull in the transliteration corpus only when the reader actually needs it
    useEffect(() => {
        if (!showTransliteration) return;
        let alive = true;
        ensureTransliteration(currentLanguage).then(() => {
            if (alive) setCorpusVersion(v => v + 1);
        });
        return () => { alive = false; };
    }, [showTransliteration, currentLanguage]);

    // Show loading while data is loading - AFTER all hooks
    if (isQuranLoading) {
        return (
            <div className="min-h-screen bg-background flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                    <span className="text-muted-foreground text-sm">{ui.loading}</span>
                </div>
            </div>
        );
    }

    if (quranError) {
        return (
            <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4 p-8 text-center">
                <p className="text-destructive font-medium">{ui.pageLoadError}</p>
                <button
                    onClick={retryQuranLoad}
                    className="px-4 py-2 bg-primary/10 text-primary rounded-lg hover:bg-primary/20 transition-colors"
                >
                    {ui.retry}
                </button>
            </div>
        );
    }

    if (!surah) {
        return <div className="p-8 text-center">{ui.surahNotFound}</div>;
    }

    const initialAyah = Math.min(surah.verse_count, resolveInitialAyah(surah.id, entryPosition));
    return (
        <div className={`min-h-screen bg-background ${readingMode === 'mushaf' ? 'pb-0' : 'pb-32'}`}>
            {/* Responsive Header */}
            {/* Responsive Header - Hidden in Mushaf Mode for Immersive View */}
            {readingMode !== 'mushaf' && (
                <div
                    className="sticky top-0 z-10 bg-card/95 backdrop-blur-md border-b px-4 lg:px-8 py-3 flex items-center justify-between"
                    style={{ paddingTop: 'calc(env(safe-area-inset-top, 0px) + 1.5rem)' }}
                >
                    <div className="flex items-center gap-4">
                        <Link to="/" className="p-2 -ml-2 hover:bg-accent rounded-full text-foreground/80">
                            <ArrowLeft className="w-6 h-6" />
                        </Link>
                        <div>
                            <h1 className="font-bold text-lg lg:text-xl">{surah.name_turkish}</h1>
                            <p className="text-xs lg:text-sm text-muted-foreground">{surah.name_arabic} • {surah.verse_count} ayet</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        {/* Desktop: Show reading mode info */}
                        <span className="hidden lg:inline text-sm text-muted-foreground capitalize">{readingMode} Mod</span>
                        <button
                            onClick={() => setIsMemorizationOpen(true)}
                            className={`p-2 lg:px-3 lg:py-2 rounded-full lg:rounded-lg flex items-center gap-2 transition-colors ${memorization
                                ? 'bg-primary/15 text-primary'
                                : 'hover:bg-accent text-foreground/80'
                                }`}
                            aria-label={ui.memorizationDrill}
                            title={ui.memorizationDrill}
                        >
                            <GraduationCap className="w-5 h-5" />
                            <span className="hidden lg:inline text-sm">{ui.memorizationDrill}</span>
                        </button>
                        <button
                            onClick={() => setIsSettingsOpen(true)}
                            className="p-2 lg:px-3 lg:py-2 hover:bg-accent rounded-full lg:rounded-lg text-foreground/80 flex items-center gap-2"
                            aria-label={ui.settings}
                        >
                            <Settings className="w-5 h-5" />
                            <span className="hidden lg:inline text-sm">Ayarlar</span>
                        </button>
                    </div>
                </div>
            )}

            {/* Content - Responsive Layout */}
            <div className={readingMode === 'mushaf'
                ? 'h-[100dvh] w-full'
                : 'max-w-2xl lg:max-w-4xl xl:max-w-5xl mx-auto px-4 lg:px-8 pb-4 pt-4 lg:pt-6'
            }>
                {/* Mushaf Mode - Real Page Images */}
                {readingMode === 'mushaf' && (
                    <div className="h-full animate-fade-in">
                        <MushafImageView
                            key={location.key}
                            surahId={surah.id}
                            initialAyah={initialAyah}
                            initialPage={entryPosition?.page ?? getPageForAyah(surah.id, initialAyah)}
                            followAudioInitially={!entryPosition}
                            onOpenSettings={() => setIsSettingsOpen(true)}
                        />
                    </div>
                )}

                {/* Digital Mode - Styled Mushaf Text */}
                {readingMode === 'digital' && (
                    <div className="animate-fade-in">
                        <MushafView
                            key={location.key}
                            surahId={surah.id}
                            initialPage={entryPosition?.page ?? getPageForAyah(surah.id, initialAyah)}
                            followAudioInitially={!entryPosition}
                            initialAyahId={currentAyahId || undefined}
                            onAyahSelect={(ayah) => setSelectedAyah(ayah)}
                        />
                    </div>
                )}

                {/* Normal Mode - Ayah by Ayah */}
                {readingMode === 'normal' && (
                    <>
                        {/* Besmele Banner (not for Surah 9 - Tawbah) */}
                        {surah.id !== 9 && (
                            <div className="besmele-banner rounded-2xl mb-6 animate-fade-in">
                                <p className="font-arabic text-2xl sm:text-3xl text-primary" dir="rtl">
                                    بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                                </p>
                                <p className="text-sm text-muted-foreground mt-2">
                                    Rahman ve Rahim olan Allah'ın adıyla
                                </p>
                            </div>
                        )}

                        {/* Surah Info Card */}
                        <div className="glass rounded-2xl p-4 mb-6 text-center animate-fade-in" style={{ animationDelay: '100ms' }}>
                            <div className="flex items-center justify-center gap-3 mb-2">
                                <span className="w-8 h-0.5 bg-gradient-to-r from-transparent to-primary/50"></span>
                                <span className="font-arabic text-xl text-primary">{surah.name_arabic}</span>
                                <span className="w-8 h-0.5 bg-gradient-to-l from-transparent to-primary/50"></span>
                            </div>
                            <h2 className="font-semibold text-lg">{surah.name_turkish}</h2>
                            <p className="text-sm text-muted-foreground">{surah.verse_count} ayet</p>
                        </div>

                        {/* Ayahs with Ornamental Dividers */}
                        {surah.ayahs.map((ayah, index) => (
                            <div
                                key={ayah.id}
                                data-ayah-id={ayah.id}
                                data-ayah-number={ayah.ayah_number}
                                className="animate-fade-in"
                                style={{ animationDelay: `${Math.min(index * 50, 500)}ms` }}
                            >
                                <AyahView
                                    ayah={ayah}
                                    surahName={surah.name_turkish}
                                    totalAyahs={surah.verse_count}
                                    onCopy={showToast}
                                    onSelect={(a) => setSelectedAyah(a)}
                                    isSelected={selectedAyah?.id === ayah.id}
                                />
                                {/* Ornamental Divider (not after last ayah) */}
                                {index < surah.ayahs.length - 1 && (
                                    <div className="ornament-divider py-2">
                                        <span className="text-primary/30">✦</span>
                                    </div>
                                )}
                            </div>
                        ))}

                        {/* End of Surah Decoration */}
                        <div className="text-center py-8 mt-4">
                            <div className="flex items-center justify-center gap-3 mb-4">
                                <span className="w-16 h-0.5 bg-gradient-to-r from-transparent to-primary/30"></span>
                                <span className="text-2xl">☪</span>
                                <span className="w-16 h-0.5 bg-gradient-to-l from-transparent to-primary/30"></span>
                            </div>
                            <p className="text-sm text-muted-foreground">
                                صَدَقَ اللَّهُ الْعَظِيمُ
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                                Yüce Allah doğru söyledi
                            </p>
                        </div>
                    </>
                )}
            </div>

            {/* Settings Panel */}
            <SettingsPanel
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
            />

            {/* Memorization drill setup */}
            <MemorizationPanel
                isOpen={isMemorizationOpen}
                onClose={() => setIsMemorizationOpen(false)}
                surahId={surah.id}
                surahName={surah.name_turkish}
                totalAyahs={surah.verse_count}
                surahFirstAyahId={surah.ayahs[0]?.id ?? 1}
                suggestedAyah={
                    memorization?.fromAyah ??
                    selectedAyah?.ayah_number ??
                    currentAyahNumber ??
                    (lastRead?.surahId === surah.id ? lastRead.ayahNumber : undefined)
                }
            />

            {/* Toast */}
            <Toast
                message={toast.message}
                isVisible={toast.isVisible}
                onHide={hideToast}
            />

            {/* Content Panel - Expandable Tefsir/Meal - Hidden in Mushaf Mode */}
            {readingMode !== 'mushaf' && (
                <ContentPanel
                    currentAyah={selectedAyah || (currentAyahId ? surah.ayahs.find(a => a.id === currentAyahId) || null : null)}
                    surahName={surah.name_turkish}
                />
            )}
        </div>
    );
}
