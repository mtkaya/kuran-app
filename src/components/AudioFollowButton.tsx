import { LocateFixed } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import { getAudioFollowStrings } from '../i18n/audioFollow';

interface AudioFollowButtonProps {
    isFollowing: boolean;
    onToggle: () => void;
    disabled?: boolean;
}

export function AudioFollowButton({ isFollowing, onToggle, disabled = false }: AudioFollowButtonProps) {
    const { currentLanguage } = useLanguage();
    const label = getUIStrings(currentLanguage).followAudio;
    const states = getAudioFollowStrings(currentLanguage);
    return (
        <button
            type="button"
            onClick={onToggle}
            disabled={disabled}
            aria-label={label}
            aria-pressed={isFollowing}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium shadow-sm disabled:opacity-50 ${isFollowing
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-foreground border-border hover:bg-accent'}`}
        >
            <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="flex flex-col items-start text-start leading-tight">
                <span>{label}</span>
                <span className="text-xs font-normal">{isFollowing ? states.on : states.off}</span>
            </span>
        </button>
    );
}
