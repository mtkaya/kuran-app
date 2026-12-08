import { Routes, Route } from 'react-router-dom';
import {
    useState,
    useMemo,
    useEffect,
    lazy,
    Suspense,
    useCallback,
} from 'react';
import { useQuranData } from './hooks/useQuranData';
import { useLanguage } from './context/LanguageContext';
import { getUIStrings } from './i18n/strings';
import { SettingsPanel } from './components/SettingsPanel';
import { useSettingsStore } from './store/settingsStore';
import { useBookmarkStore } from './store/bookmarkStore';
import { useReadingStore } from './store/readingStore';
import { useNotesStore } from './store/notesStore';
import { SplashScreen } from './components/SplashScreen';
import { useNativeFeatures } from './hooks/useNativeFeatures';
import { AudioPlayer } from './components/AudioPlayer';
import {
    PWAInstallBanner,
    PWAUpdateBanner,
    OfflineIndicator,
} from './components/PWAComponents';
import { TutorialOverlay } from './components/TutorialOverlay';
import { ReadingCenter } from './pages/ReadingCenter';

const Reader = lazy(() => import('./pages/Reader'));
const Search = lazy(() => import('./pages/Search'));
const Notes = lazy(() => import('./pages/Notes'));
const RevelationOrder = lazy(() => import('./pages/RevelationOrder'));
const JuzList = lazy(() => import('./pages/JuzList'));

function App() {
    const { currentLanguage } = useLanguage();
    const [isHydrated, setIsHydrated] = useState(false);
    const [isSettingsOpen, setIsSettingsOpen] = useState(false);
    const [showSplash, setShowSplash] = useState(true);
    const readingMode = useSettingsStore((state) => state.readingMode);
    useNativeFeatures();
    useEffect(() => {
        useSettingsStore.getState().hydrate();
        useBookmarkStore.getState().hydrate();
        useReadingStore.getState().hydrate();
        useNotesStore.getState().loadNotes();
        setIsHydrated(true);
    }, []);
    const { quranData, isLoading, error, retry } =
        useQuranData(currentLanguage);
    const ui = useMemo(() => getUIStrings(currentLanguage), [currentLanguage]);
    const finishSplash = useCallback(() => setShowSplash(false), []);
    if (showSplash)
        return <SplashScreen onComplete={finishSplash} minDisplayTime={2500} />;
    if (isHydrated && !isLoading && error)
        return (
            <div className="min-h-screen bg-background flex items-center justify-center px-6">
                <div className="text-center space-y-4">
                    <p className="text-destructive">{ui.pageLoadError}</p>
                    <button onClick={retry} className="reading-primary">
                        {ui.retry}
                    </button>
                </div>
            </div>
        );
    if (!isHydrated || isLoading)
        return (
            <div
                role="status"
                className="min-h-screen bg-background flex items-center justify-center text-muted-foreground"
            >
                {ui.loading}
            </div>
        );
    return (
        <div className="min-h-screen bg-background text-foreground">
            <Suspense
                fallback={
                    <div
                        role="status"
                        className="min-h-screen flex items-center justify-center"
                    >
                        {ui.loading}
                    </div>
                }
            >
                <Routes>
                    <Route
                        path="/"
                        element={
                            <ReadingCenter
                                surahs={quranData}
                                onOpenSettings={() => setIsSettingsOpen(true)}
                            />
                        }
                    />
                    <Route path="/surah/:id" element={<Reader />} />
                    <Route path="/search" element={<Search />} />
                    <Route path="/notes" element={<Notes />} />
                    <Route
                        path="/revelation-order"
                        element={<RevelationOrder />}
                    />
                    <Route path="/juz-list" element={<JuzList />} />
                </Routes>
            </Suspense>
            <SettingsPanel
                isOpen={isSettingsOpen}
                onClose={() => setIsSettingsOpen(false)}
            />
            {readingMode !== 'mushaf' && <AudioPlayer />}
            <PWAInstallBanner />
            <PWAUpdateBanner />
            <OfflineIndicator />
            <TutorialOverlay />
        </div>
    );
}
export default App;
