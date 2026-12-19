import { LocateFixed } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';

interface AudioFollowButtonProps {
    isFollowing: boolean;
    onToggle: () => void;
    disabled?: boolean;
}

export function AudioFollowButton({ isFollowing, onToggle, disabled = false }: AudioFollowButtonProps) {
    const { currentLanguage } = useLanguage();
    const label = getUIStrings(currentLanguage).followAudio;
    return (
        <button
            type="button"
            onClick={onToggle}
            disabled={disabled}
            aria-pressed={isFollowing}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium shadow-sm disabled:opacity-50 ${isFollowing
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-foreground border-border hover:bg-accent'}`}
        >
            <LocateFixed className="w-4 h-4 shrink-0" aria-hidden="true" />
            {label}
        </button>
    );
}
