import { Play } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';

interface AudioFollowButtonProps {
    isFollowing: boolean;
    onToggle: () => void;
}

export function AudioFollowButton({ isFollowing, onToggle }: AudioFollowButtonProps) {
    const { currentLanguage } = useLanguage();
    const label = getUIStrings(currentLanguage).followAudio;
    return (
        <button
            type="button"
            onClick={onToggle}
            aria-pressed={isFollowing}
            className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium shadow-sm ${isFollowing
                ? 'bg-primary text-primary-foreground border-primary'
                : 'bg-card text-foreground border-border hover:bg-accent'}`}
        >
            <Play className="w-4 h-4" aria-hidden="true" />
            {label}
        </button>
    );
}
