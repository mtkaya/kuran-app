import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Download, Flag } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';
import { useLanguage } from '../context/LanguageContext';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { getReaderStrings } from '../i18n/readerStrings';
import { getUIStrings } from '../i18n/strings';
import { ReaderDialog } from './ReaderDialog';
import { BrandMark } from './BrandMark';
import '../styles/intro.css';
import { INTRO_REPLAY_EVENT } from '../utils/intro';

export function TutorialOverlay() {
    const { hasSeenTutorial, setHasSeenTutorial } = useSettingsStore();
    const { currentLanguage } = useLanguage();
    const s = getReadingCenterStrings(currentLanguage), labels = getReaderStrings(currentLanguage), ui = getUIStrings(currentLanguage);
    const [step, setStep] = useState(0);
    const [replaying, setReplaying] = useState(false);
    useEffect(() => {
        const replay = () => { setStep(0); setReplaying(true); };
        window.addEventListener(INTRO_REPLAY_EVENT, replay);
        return () => window.removeEventListener(INTRO_REPLAY_EVENT, replay);
    }, []);
    const close = useCallback(() => {
        // Replaying the guide must not rewrite the user's saved settings.
        if (!hasSeenTutorial) setHasSeenTutorial(true);
        setReplaying(false);
        setStep(0);
    }, [hasSeenTutorial, setHasSeenTutorial]);
    if (hasSeenTutorial && !replaying) return null;
    const steps = [
        { title: s.title, description: s.subtitle, icon: BookOpen },
        { title: s.fixedMarker, description: `${s.markerHint} ${s.noMarkerHint}`, icon: Flag },
        { title: s.backupTitle, description: `${s.backupHint} ${s.privacy}`, icon: Download },
    ];
    const current = steps[step], Icon = current.icon;
    return <div className="reader-theme app-welcome" dir={currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr'}>
        <ReaderDialog title={current.title} closeLabel={ui.close} onClose={close}>
            <div className="app-welcome-content">
                <div className="app-intro-mark" aria-hidden="true">{step === 0 ? <BrandMark size={72} /> : <Icon size={42} strokeWidth={1.3} />}</div>
                <p className="app-welcome-step" aria-label={`${step + 1} / ${steps.length}`}><bdi>{step + 1} / {steps.length}</bdi></p>
                <p className="app-welcome-description">{current.description}</p>
                <button type="button" className="app-welcome-action" onClick={() => step === steps.length - 1 ? close() : setStep(value => value + 1)}>
                    {step === steps.length - 1 ? s.start : labels.next}
                </button>
            </div>
        </ReaderDialog>
    </div>;
}
