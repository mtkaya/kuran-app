import { useEffect, useRef, useState } from 'react';
import type { LanguageCode } from '../context/LanguageContext';
import { getBrandCopy, getBrandDirection } from '../i18n/brand';
import { BrandMark } from './BrandMark';
import '../styles/brand.css';

interface SplashScreenProps {
    onComplete: () => void;
    minDisplayTime?: number;
    language?: LanguageCode;
}

export const SPLASH_HOLD_MS = 1000;
export const SPLASH_FADE_MS = 250;

export function SplashScreen({
    onComplete,
    minDisplayTime = SPLASH_HOLD_MS,
    language = 'tr',
}: SplashScreenProps) {
    const [visible, setVisible] = useState(true);
    const [exiting, setExiting] = useState(false);
    const complete = useRef(onComplete);
    const completed = useRef(false);

    useEffect(() => { complete.current = onComplete; }, [onComplete]);

    useEffect(() => {
        const motion = window.matchMedia?.('(prefers-reduced-motion: reduce)');
        const hold = Number.isFinite(minDisplayTime) ? Math.max(0, minDisplayTime) : SPLASH_HOLD_MS;
        let holdTimer: ReturnType<typeof setTimeout> | undefined;
        let fadeTimer: ReturnType<typeof setTimeout> | undefined;
        const cancel = () => { clearTimeout(holdTimer); clearTimeout(fadeTimer); };
        const finish = () => {
            if (completed.current) return;
            completed.current = true;
            cancel();
            setVisible(false);
            complete.current();
        };
        const onMotionChange = () => { if (motion?.matches) finish(); };

        if (motion?.matches) {
            finish();
        } else {
            holdTimer = setTimeout(() => setExiting(true), hold);
            fadeTimer = setTimeout(finish, hold + SPLASH_FADE_MS);
        }
        motion?.addEventListener('change', onMotionChange);
        return () => {
            cancel();
            motion?.removeEventListener('change', onMotionChange);
        };
    }, [minDisplayTime]);

    if (!visible) return null;

    return (
        <div
            className={`brand-splash${exiting ? ' brand-splash--exiting' : ''}`}
            role="status"
            aria-label="The Holy Quran: Indexed"
            dir={getBrandDirection(language)}
            lang={language}
        >
            <div className="brand-splash-identity">
                <BrandMark size={140} />
                <h1 dir="ltr" lang="en">The Holy Quran</h1>
                <p className="brand-splash-index" dir="ltr" lang="en">INDEXED</p>
            </div>
            <p className="brand-splash-tagline">{getBrandCopy(language).tagline}</p>
        </div>
    );
}
