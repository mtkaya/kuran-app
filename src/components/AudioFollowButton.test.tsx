import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { LanguageCode } from '../context/LanguageContext';
import { AudioFollowButton } from './AudioFollowButton';

const language = vi.hoisted(() => ({ currentLanguage: 'tr' as LanguageCode }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => language }));

const labels: Record<LanguageCode, string> = {
    tr: 'Okunan ayeti takip et',
    en: 'Follow the verse being recited',
    de: 'Dem rezitierten Vers folgen',
    fr: 'Suivre le verset récité',
    zh: '跟随正在诵读的经文',
    ar: 'متابعة الآية المتلوة',
    id: 'Ikuti ayat yang sedang dibacakan',
    ur: 'تلاوت کی جانے والی آیت کے ساتھ چلیں',
    bn: 'যে আয়াত তিলাওয়াত হচ্ছে তা অনুসরণ করুন',
};

describe('audio follow control wording', () => {
    afterEach(cleanup);

    it.each(Object.entries(labels))('names the recited verse and preserves the toggle in %s', (code, label) => {
        language.currentLanguage = code as LanguageCode;
        const onToggle = vi.fn();
        const { rerender } = render(<AudioFollowButton isFollowing={false} onToggle={onToggle} />);
        const button = screen.getByRole('button', { name: label });
        expect(button).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(button);
        expect(onToggle).toHaveBeenCalledTimes(1);
        rerender(<AudioFollowButton isFollowing={true} onToggle={onToggle} />);
        expect(screen.getByRole('button', { name: label })).toHaveAttribute('aria-pressed', 'true');
    });

    it('does not enable following when page mapping is unavailable', () => {
        language.currentLanguage = 'tr';
        const onToggle = vi.fn();
        render(<AudioFollowButton isFollowing={false} onToggle={onToggle} disabled />);
        const button = screen.getByRole('button', { name: labels.tr });
        expect(button).toBeDisabled();
        fireEvent.click(button);
        expect(onToggle).not.toHaveBeenCalled();
    });
});
