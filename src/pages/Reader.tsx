import { useParams, useLocation } from 'react-router-dom';
import { useQuranData } from '../hooks/useQuranData';
import { NormalReader } from '../components/NormalReader';
import { MushafView } from '../components/MushafView';
import { MushafImageView } from '../components/MushafImageView';
import { resolveInitialAyah } from '../utils/mushafPosition';
import { readingTarget } from '../utils/readingTarget';
import { getPageForAyah } from '../data/pageMapping';
import { imagePageForAyah } from '../utils/imageMushafPages';
import { MemorizationPanel } from '../components/MemorizationPanel';
import { ensureTransliteration } from '../data/transliteration';
import { useLanguage } from '../context/LanguageContext';
import { useMemo, useState, useEffect, useLayoutEffect } from 'react';
import { getUIStrings } from '../i18n/strings';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { SettingsPanel } from '../components/SettingsPanel';
import { Toast, useToast } from '../components/Toast';
import { Ayah } from '../types';

export default function Reader() {
    const { id } = useParams();
    const location = useLocation();
    // Capture the navigation target before children start automatic tracking.
    const entryPosition = useMemo(() => readingTarget(Number(id), location.search,
        useReadingStore.getState().lastRead), [id, location.key, location.search]);
    const [appliedNavigation, setAppliedNavigation] = useState<string | null>(null);
    const { currentLanguage } = useLanguage();
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [isMemorizationOpen, setIsMemorizationOpen] = useState(false);
    // Bumped when the transliteration corpus finishes loading, so the ayah
    // rows re-read it
    const [corpusVersion, setCorpusVersion] = useState(0);
    const [selectedAyah, setSelectedAyah] = useState<Ayah | null>(null);
    const { toast, showToast, hideToast } = useToast();
    const { readingMode, showTransliteration, mushafEdition } = useSettingsStore();

    const { quranData, isLoading: isQuranLoading, error: quranError, retry: retryQuranLoad } = useQuranData(currentLanguage);
    const ui = useMemo(() => getUIStrings(currentLanguage), [currentLanguage]);
    const surah = quranData.find(s => s.id === Number(id));

    useLayoutEffect(() => {
        const query = new URLSearchParams(location.search);
        if (query.has('mode') && entryPosition?.readingMode) useSettingsStore.getState().setReadingMode(entryPosition.readingMode);
        if (query.has('edition') && entryPosition?.mushafEdition) useSettingsStore.getState().setMushafEdition(entryPosition.mushafEdition);
        setAppliedNavigation(location.key);
    }, [location.key, location.search, entryPosition]);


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
    if (isQuranLoading || appliedNavigation !== location.key) {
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

    if (readingMode === 'normal') return (
        <div className="reader-theme">
            <NormalReader key={`${surah.id}:${currentLanguage}`} surah={surah} surahs={quranData} corpusVersion={corpusVersion}
                followAudioInitially={!entryPosition}
                onSelect={setSelectedAyah} onSettings={() => setIsSettingsOpen(true)}
                onMemorization={() => setIsMemorizationOpen(true)} onMessage={showToast} />
            <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            <MemorizationPanel isOpen={isMemorizationOpen} onClose={() => setIsMemorizationOpen(false)}
                surahId={surah.id} surahName={surah.name_turkish} totalAyahs={surah.verse_count}
                surahFirstAyahId={surah.ayahs[0]?.id ?? 1}
                suggestedAyah={selectedAyah?.surah_id === surah.id ? selectedAyah.ayah_number : 1} />
            <Toast message={toast.message} isVisible={toast.isVisible} onHide={hideToast} />
        </div>
    );

    if (readingMode === 'digital') {
        const target = surah.ayahs.find(ayah => ayah.ayah_number === initialAyah);
        const memorizationSurah = quranData.find(item => item.id === selectedAyah?.surah_id) ?? surah;
        return <div className="reader-theme">
            <MushafView key={location.key + ':' + surah.id} surahId={surah.id}
                initialPage={entryPosition?.page ?? target?.page ?? getPageForAyah(surah.id, initialAyah)}
                initialAyahId={target?.id} followAudioInitially={!entryPosition}
                onAyahSelect={setSelectedAyah} onOpenSettings={() => setIsSettingsOpen(true)}
                onMemorization={ayah => { setSelectedAyah(ayah); setIsMemorizationOpen(true); }} onMessage={showToast} />
            <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
            <MemorizationPanel isOpen={isMemorizationOpen} onClose={() => setIsMemorizationOpen(false)}
                surahId={memorizationSurah.id} surahName={memorizationSurah.name_turkish} totalAyahs={memorizationSurah.verse_count}
                surahFirstAyahId={memorizationSurah.ayahs[0]?.id ?? 1} suggestedAyah={selectedAyah?.ayah_number ?? initialAyah} />
            <Toast message={toast.message} isVisible={toast.isVisible} onHide={hideToast} />
        </div>;
    }

    // Existing image pages keep their filename-based identity. Digital/normal
    // page indexes must not be reused as Diyanet image addresses.
    const savedImagePage = entryPosition?.readingMode === 'mushaf' &&
        (entryPosition.mushafEdition ?? mushafEdition) === mushafEdition ? entryPosition.page : undefined;
    return <div className="min-h-screen bg-background pb-0">
        <div className="h-[100dvh] w-full"><div className="h-full animate-fade-in">
            <MushafImageView key={location.key + ':' + surah.id} surahId={surah.id}
                initialAyah={initialAyah} initialPage={savedImagePage ?? imagePageForAyah(mushafEdition, surah.id, initialAyah, quranData) ?? 1}
                followAudioInitially={!entryPosition} onOpenSettings={() => setIsSettingsOpen(true)} />
        </div></div>
        <SettingsPanel isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
        <Toast message={toast.message} isVisible={toast.isVisible} onHide={hideToast} />
    </div>;
}
