import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SettingsPanel } from './SettingsPanel';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { getUIStrings } from '../i18n/strings';

vi.mock('../context/LanguageContext', () => ({
    useLanguage: () => ({ currentLanguage: 'tr', setLanguage: vi.fn() }),
    LANGUAGES: [{ code: 'tr', nativeName: 'Türkçe' }],
}));
vi.mock('./PersistenceNotice', () => ({ PersistenceNotice: () => null }));

describe('digital font picker', () => {
    beforeEach(() => {
        localStorage.clear();
        useSettingsStore.setState({ ...DEFAULT_SETTINGS, digitalArabicFont: undefined });
    });
    afterEach(cleanup);
    it.each(['normal', 'digital'] as const)('shows the effective default and allows an explicit Amiri choice in %s mode', readingMode => {
        useSettingsStore.setState({ readingMode });
        render(<SettingsPanel isOpen onClose={vi.fn()} />);
        expect(screen.getByRole('button', { name: 'Scheherazade New' })).toHaveAttribute('aria-pressed', 'true');
        fireEvent.click(screen.getByRole('button', { name: getUIStrings('tr').fontAmiri }));
        expect(useSettingsStore.getState().digitalArabicFont).toBe('Amiri Quran');
        expect(screen.getByRole('button', { name: getUIStrings('tr').fontAmiri })).toHaveAttribute('aria-pressed', 'true');
        expect(useSettingsStore.getState().arabicFont).toBe('Amiri Quran');
        expect(useSettingsStore.getState().theme).toBe('system');
    });
    it('does not change the separate digital choice when adjusting the legacy Mushaf font', () => {
        useSettingsStore.setState({ readingMode: 'mushaf', digitalArabicFont: 'Amiri Quran' });
        render(<SettingsPanel isOpen onClose={vi.fn()} />);
        fireEvent.click(screen.getByRole('button', { name: 'Scheherazade New' }));
        expect(useSettingsStore.getState().arabicFont).toBe('Scheherazade New');
        expect(useSettingsStore.getState().digitalArabicFont).toBe('Amiri Quran');
    });
});
