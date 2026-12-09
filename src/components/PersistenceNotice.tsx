import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, X } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getPersistenceStrings } from '../i18n/persistence';
import { usePendingChanges } from '../hooks/usePendingChanges';
import { retryPendingChanges } from '../storage/storage';
import '../styles/persistence.css';

// Inline copies keep retry reachable inside modal focus traps. Only the
// global notice announces changes, guards navigation and reserves screen space.
export function PersistenceNotice({ inline = false }: { inline?: boolean }) {
    const pending = usePendingChanges();
    const { currentLanguage } = useLanguage();
    const s = getPersistenceStrings(currentLanguage);
    const [retryFailed, setRetryFailed] = useState(false);
    const [justSaved, setJustSaved] = useState(false);
    const previous = useRef(pending);
    const notice = useRef<HTMLDivElement>(null);
    const focusOnSuccess = useRef(false);

    useLayoutEffect(() => {
        if (pending) setJustSaved(false);
        else if (previous.current && !inline) setJustSaved(true);
        if (!pending) setRetryFailed(false);
        previous.current = pending;
    }, [pending, inline]);

    useEffect(() => {
        if (!justSaved) return;
        if (focusOnSuccess.current) {
            notice.current?.focus();
            focusOnSuccess.current = false;
        }
        const timer = setTimeout(() => setJustSaved(false), 6000);
        return () => clearTimeout(timer);
    }, [justSaved]);

    useEffect(() => {
        if (inline || !pending) return;
        const preventExit = (event: BeforeUnloadEvent) => {
            event.preventDefault();
            event.returnValue = '';
        };
        window.addEventListener('beforeunload', preventExit);
        return () => window.removeEventListener('beforeunload', preventExit);
    }, [pending, inline]);

    useLayoutEffect(() => {
        if (inline) return;
        const root = document.documentElement;
        const measure = () => root.style.setProperty('--persistence-notice-height', `${notice.current?.getBoundingClientRect().height ?? 0}px`);
        measure();
        const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
        if (notice.current) observer?.observe(notice.current);
        window.addEventListener('resize', measure);
        return () => {
            observer?.disconnect();
            window.removeEventListener('resize', measure);
            root.style.removeProperty('--persistence-notice-height');
        };
    }, [inline, pending, justSaved, retryFailed, currentLanguage]);

    if (!pending && (!justSaved || inline)) return null;
    return <div ref={notice} tabIndex={-1}
        className={`persistence-notice${inline ? ' persistence-notice--inline' : ''}${pending ? '' : ' persistence-notice--saved'}`}
        role={inline ? 'group' : pending ? 'alert' : 'status'}
        aria-label={inline ? s.title : undefined}
        dir={currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr'}>
        <div className="persistence-notice-content">
            {pending ? <AlertTriangle size={23} aria-hidden="true" /> : <CheckCircle2 size={23} aria-hidden="true" />}
            <div className="persistence-notice-copy">
                <p className="persistence-notice-title">{pending ? s.title : s.saved}</p>
                {pending && <p>{s.hint}</p>}
                {pending && retryFailed && <p className="persistence-retry-failed" role={inline ? 'status' : undefined}>{s.retryFailed}</p>}
            </div>
            {pending ? <button type="button" onClick={event => {
                focusOnSuccess.current = document.activeElement === event.currentTarget;
                setRetryFailed(!retryPendingChanges());
            }}><RefreshCw size={18} aria-hidden="true" />{s.retry}</button>
                : <button type="button" aria-label={s.close} onClick={() => setJustSaved(false)}><X size={18} aria-hidden="true" />{s.close}</button>}
        </div>
    </div>;
}
