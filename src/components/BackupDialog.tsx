import { ChangeEvent, useEffect, useRef, useState } from 'react';
import {
    Download,
    Upload,
    X,
    ShieldCheck,
    FileJson,
    CheckCircle2,
} from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import {
    BackupError,
    createBackup,
    createRecoveryBackup,
    MAX_BACKUP_BYTES,
    parseBackup,
    PersonalBackup,
    planRestore,
} from '../storage/backup';
import { getPersonalDataSnapshot, restorePersonalData, PRE_RESTORE_BACKUP_KEY } from '../storage/storage';
import { exportBackupFile } from '../services/backupFile';
import { useReadingStore } from '../store/readingStore';
import { useNotesStore } from '../store/notesStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { useSettingsStore } from '../store/settingsStore';
import { PersistenceNotice } from './PersistenceNotice';

export function BackupDialog({ onClose }: { onClose: () => void }) {
    const { currentLanguage, setLanguage } = useLanguage();
    const s = getReadingCenterStrings(currentLanguage);
    const [backup, setBackup] = useState<PersonalBackup | null>(null);
    const [mode, setMode] = useState<'merge' | 'replace'>('merge');
    const [confirmed, setConfirmed] = useState(false);
    const [includeSettings, setIncludeSettings] = useState(false);
    const [busy, setBusy] = useState(false);
    const [message, setMessage] = useState<'' | 'exported' | 'restored'>('');
    const [error, setError] = useState('');
    const [hasRecovery, setHasRecovery] = useState(() => {
        try { return localStorage.getItem(PRE_RESTORE_BACKUP_KEY) !== null; } catch { return false; }
    });
    const panel = useRef<HTMLDivElement>(null);
    const request = useRef(0);
    const busyRef = useRef(false);
    useEffect(() => {
        const back = (event: Event) => {
            event.preventDefault();
            if (!busyRef.current) onClose();
        };
        window.addEventListener('kuran-native-back', back);
        return () => window.removeEventListener('kuran-native-back', back);
    }, [onClose]);
    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        const oldOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        panel.current?.focus();
        return () => {
            request.current++;
            document.body.style.overflow = oldOverflow;
            previous?.focus();
        };
    }, []);
    const fail = (reason: unknown) =>
        setError(reason instanceof BackupError ? s[reason.code] : s.failed);
    const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        const currentRequest = ++request.current;
        setBackup(null);
        setError('');
        setMessage('');
        setConfirmed(false);
        setMode('merge');
        setBusy(true);
        busyRef.current = true;
        try {
            if (file.size > MAX_BACKUP_BYTES) throw new BackupError('tooLarge');
            const parsed = parseBackup(await file.text());
            if (currentRequest === request.current) setBackup(parsed);
        } catch (reason) {
            if (currentRequest === request.current) fail(reason);
        } finally {
            if (currentRequest === request.current) {
                setBusy(false);
                busyRef.current = false;
            }
        }
    };
    const exportFile = async (recovery = false) => {
        setBusy(true);
        busyRef.current = true;
        setError('');
        setMessage('');
        try {
            await exportBackupFile(
                recovery ? createRecoveryBackup(currentLanguage) : createBackup(getPersonalDataSnapshot(), currentLanguage),
            );
            setMessage('exported');
        } catch (reason) {
            fail(reason);
        } finally {
            setBusy(false);
            busyRef.current = false;
        }
    };
    const restore = () => {
        if (!backup || busyRef.current || (mode === 'replace' && !confirmed))
            return;
        setError('');
        setMessage('');
        try {
            // Use current data, including edits made after selecting the file.
            restorePersonalData(
                planRestore(
                    getPersonalDataSnapshot(),
                    backup.data,
                    mode,
                    includeSettings,
                ),
                currentLanguage,
            );
            useReadingStore.getState().hydrate();
            useBookmarkStore.getState().hydrate();
            useNotesStore.getState().loadNotes();
            useSettingsStore.getState().hydrate();
            if (includeSettings) setLanguage(backup.language);
            setBackup(null);
            setConfirmed(false);
            setMessage('restored');
            setHasRecovery(true);
        } catch (reason) {
            fail(reason);
        }
    };
    return (
        <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
            onMouseDown={(e) => {
                if (e.target === e.currentTarget && !busyRef.current) onClose();
            }}
        >
            <div
                ref={panel}
                role="dialog"
                aria-modal="true"
                aria-labelledby="backup-title"
                aria-describedby="backup-privacy"
                tabIndex={-1}
                className="reading-backup w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-card text-card-foreground p-5 sm:p-8 shadow-2xl outline-none"
                dir={
                    currentLanguage === 'ar' || currentLanguage === 'ur'
                        ? 'rtl'
                        : 'ltr'
                }
                onKeyDown={(event) => {
                    if (event.key === 'Escape' && !busyRef.current) {
                        event.stopPropagation();
                        onClose();
                    }
                    if (event.key !== 'Tab') return;
                    const controls = [
                        ...(panel.current?.querySelectorAll<HTMLElement>(
                            'button:not(:disabled), input:not(:disabled), [tabindex="0"]',
                        ) ?? []),
                    ];
                    const first = controls[0],
                        last = controls[controls.length - 1];
                    if (
                        event.shiftKey &&
                        (document.activeElement === first ||
                            document.activeElement === panel.current)
                    ) {
                        event.preventDefault();
                        last?.focus();
                    } else if (
                        !event.shiftKey &&
                        (document.activeElement === last ||
                            document.activeElement === panel.current)
                    ) {
                        event.preventDefault();
                        first?.focus();
                    }
                }}
            >
                <div className="flex items-start justify-between gap-4 mb-4">
                    <div>
                        <ShieldCheck className="w-8 h-8 text-primary mb-3" />
                        <h2
                            id="backup-title"
                            className="text-2xl font-semibold"
                        >
                            {s.backupTitle}
                        </h2>
                    </div>
                    <button
                        className="reading-icon"
                        aria-label={s.close}
                        disabled={busy}
                        onClick={onClose}
                    >
                        <X size={21} />
                    </button>
                </div>
                <p
                    id="backup-privacy"
                    className="text-sm text-muted-foreground leading-relaxed"
                >
                    {s.privacy}
                </p>
                <PersistenceNotice inline />
                <div className="grid sm:grid-cols-2 gap-3 my-6">
                    <button
                        className="reading-primary justify-center"
                        disabled={busy}
                        onClick={() => { void exportFile(); }}
                    >
                        <Download size={19} />
                        {s.export}
                    </button>
                    <label
                        className={`reading-secondary cursor-pointer justify-center ${busy ? 'opacity-50 pointer-events-none' : ''}`}
                    >
                        <Upload size={19} />
                        {s.import}
                        <input
                            className="sr-only"
                            type="file"
                            accept="application/json,.json"
                            aria-label={s.import}
                            disabled={busy}
                            onChange={chooseFile}
                        />
                    </label>
                </div>
                {hasRecovery && <button className="reading-secondary w-full mb-5 justify-center" disabled={busy}
                    onClick={() => { void exportFile(true); }}><Download size={18} />{s.exportRecovery}</button>}
                {backup && (
                    <section
                        className="rounded-2xl border border-border bg-secondary/40 p-4 space-y-4"
                        aria-label={s.preview}
                    >
                        <h3 className="font-semibold flex gap-2 items-center">
                            <FileJson size={19} />
                            {s.preview}
                        </h3>
                        <p className="text-sm text-muted-foreground">
                            {s.created}:{' '}
                            {new Date(backup.createdAt).toLocaleString(
                                currentLanguage,
                            )}
                        </p>
                        <dl className="grid grid-cols-2 gap-3 text-sm">
                            <div>
                                <dt>{s.notes}</dt>
                                <dd className="text-xl font-semibold">
                                    {backup.data.notes.length}
                                </dd>
                            </div>
                            <div>
                                <dt>{s.saved}</dt>
                                <dd className="text-xl font-semibold">
                                    {backup.data.bookmarks.length}
                                </dd>
                            </div>
                            <div>
                                <dt>{s.lastRead}</dt>
                                <dd>
                                    {backup.data.lastRead
                                        ? `${backup.data.lastRead.surahName} · ${backup.data.lastRead.ayahNumber}`
                                        : '—'}
                                </dd>
                            </div>
                            <div>
                                <dt>{s.fixedMarker}</dt>
                                <dd>
                                    {backup.data.readingMarker
                                        ? `${backup.data.readingMarker.surahName} · ${backup.data.readingMarker.ayahNumber}`
                                        : '—'}
                                </dd>
                            </div>
                        </dl>
                        <fieldset className="space-y-3">
                            {(['merge', 'replace'] as const).map((option) => (
                                <label
                                    key={option}
                                    className="flex gap-3 items-start cursor-pointer py-1"
                                >
                                    <input
                                        type="radio"
                                        name="restore-mode"
                                        checked={mode === option}
                                        onChange={() => {
                                            setMode(option);
                                            setConfirmed(false);
                                        }}
                                        className="mt-1"
                                    />
                                    <span>
                                        <span className="font-medium">
                                            {s[option]}
                                        </span>
                                        <span className="block text-sm text-muted-foreground">
                                            {option === 'merge'
                                                ? s.mergeHint
                                                : s.replaceHint}
                                        </span>
                                    </span>
                                </label>
                            ))}
                        </fieldset>
                        {mode === 'replace' && (
                            <label className="flex gap-3 items-start text-sm p-3 rounded-xl bg-destructive/10">
                                <input
                                    type="checkbox"
                                    checked={confirmed}
                                    onChange={(e) =>
                                        setConfirmed(e.target.checked)
                                    }
                                    className="mt-1"
                                />
                                {s.confirmReplace}
                            </label>
                        )}
                        <label className="flex gap-3 items-start text-sm py-2">
                            <input
                                type="checkbox"
                                checked={includeSettings}
                                onChange={(e) =>
                                    setIncludeSettings(e.target.checked)
                                }
                                className="mt-1"
                            />
                            {s.includeSettings}
                        </label>
                        <p className="text-xs text-muted-foreground">
                            {s.recovery}
                        </p>
                        <button
                            className="reading-primary w-full justify-center"
                            disabled={
                                busy || (mode === 'replace' && !confirmed)
                            }
                            onClick={restore}
                        >
                            {s.restore}
                        </button>
                    </section>
                )}
                {error && (
                    <p role="alert" className="text-destructive text-sm mt-4">
                        {error}
                    </p>
                )}
                <p
                    role="status"
                    className="text-sm text-primary mt-4 flex items-center gap-2"
                >
                    {message && (
                        <>
                            <CheckCircle2 size={18} />
                            {s[message]}
                        </>
                    )}
                </p>
            </div>
        </div>
    );
}
