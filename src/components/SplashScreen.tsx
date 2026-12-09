import { useEffect, useRef, useState } from 'react';
import { BookOpen } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import '../styles/intro.css';

interface Props { onComplete: () => void; minDisplayTime?: number }

export function SplashScreen({ onComplete, minDisplayTime = 900 }: Props) {
    const { currentLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage);
    const [fading, setFading] = useState(false);
    const [complete, setComplete] = useState(false);
    const callback = useRef(onComplete);
    callback.current = onComplete;
    useEffect(() => {
        let exitTimer: ReturnType<typeof setTimeout> | undefined;
        const timer = setTimeout(() => {
            setFading(true);
            const duration = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 180;
            exitTimer = setTimeout(() => { setComplete(true); callback.current(); }, duration);
        }, Math.max(0, minDisplayTime));
        return () => { clearTimeout(timer); if (exitTimer !== undefined) clearTimeout(exitTimer); };
    }, [minDisplayTime]);
    if (complete) return null;
    return <div className={`reader-theme app-intro ${fading ? 'is-leaving' : ''}`} dir={currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr'}>
        <main className="app-intro-content">
            <div className="app-intro-mark" aria-hidden="true"><BookOpen size={52} strokeWidth={1.3} /></div>
            <h1>{ui.appTitle}</h1>
            <p className="app-intro-subtitle">{ui.appSubtitle}</p>
            <div className="app-intro-loading" role="status"><span className="app-intro-track" aria-hidden="true"><span /></span><span>{ui.loading}</span></div>
        </main>
        <p className="app-intro-brand">Arfhause</p>
    </div>;
}
