import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SettingsPanel } from './SettingsPanel';
import { LanguageProvider, LANGUAGES } from '../context/LanguageContext';
import { useSettingsStore } from '../store/settingsStore';
import { getUIStrings } from '../i18n/strings';
import { getLegacyFontNotice } from '../i18n/fontStrings';
import { ARABIC_FONT_OPTIONS, BUNDLED_ARABIC_FONT, UNAVAILABLE_ARABIC_FONT } from '../utils/arabicFont';
import { DEFAULT_STORAGE } from '../storage/types';
import { clearAllData } from '../storage/storage';

beforeEach(() => {
    clearAllData(); localStorage.clear();
    localStorage.setItem('quran-app-language', 'tr');
    localStorage.setItem('kuran-app-data', JSON.stringify({ ...DEFAULT_STORAGE,
        settings: { ...DEFAULT_STORAGE.settings, arabicFont: UNAVAILABLE_ARABIC_FONT },
    }));
    useSettingsStore.getState().hydrate();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); clearAllData(); });
function mount() {
    return render(<LanguageProvider><SettingsPanel isOpen onClose={vi.fn()} /></LanguageProvider>);
}

describe('honest font choices and legacy fallback', () => {
    it('explains the effective font without rewriting a saved legacy preference', () => {
        const before = localStorage.getItem('kuran-app-data');
        const { container } = mount(), ui = getUIStrings('tr');
        expect(screen.getByRole('status')).toHaveTextContent(getLegacyFontNotice('tr'));
        expect(screen.getByRole('button', { name: ui.fontAmiri })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.queryByRole('button', { name: ui.fontMushaf })).toBeNull();
        expect(container.querySelector('.preview-text')).toHaveStyle({ fontFamily: "'Amiri Quran', serif" });
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
        expect(useSettingsStore.getState().arabicFont).toBe(UNAVAILABLE_ARABIC_FONT);
    });
    it.each(ARABIC_FONT_OPTIONS)('keeps $id selectable and persists it only on explicit selection', font => {
        mount();
        fireEvent.click(screen.getByRole('button', { name: font.id === 'Scheherazade New' ? font.id : getUIStrings('tr')[font.labelKey] }));
        expect(useSettingsStore.getState().digitalArabicFont).toBe(font.id);
        expect(useSettingsStore.getState().arabicFont).toBe(UNAVAILABLE_ARABIC_FONT);
        const settings = JSON.parse(localStorage.getItem('kuran-app-data')!).settings;
        expect(settings.digitalArabicFont).toBe(font.id);
        expect(settings.arabicFont).toBe(UNAVAILABLE_ARABIC_FONT);
        expect(screen.queryByRole('status')).toBeNull();
    });
    it('does not show the legacy notice for the default offline font', () => {
        useSettingsStore.setState({ arabicFont: BUNDLED_ARABIC_FONT });
        mount(); expect(screen.queryByRole('status')).toBeNull();
    });
    it.each(['light', 'dark'] as const)('keeps the offline fallback when selecting %s mode', theme => {
        mount();
        const ui = getUIStrings('tr');
        fireEvent.click(screen.getByRole('button', { name: theme === 'light' ? ui.lightMode : ui.darkMode }));
        const settings = JSON.parse(localStorage.getItem('kuran-app-data')!).settings;
        expect(settings.theme).toBe(theme);
        expect(settings.arabicFont).toBe(UNAVAILABLE_ARABIC_FONT);
        expect(document.documentElement.classList.contains('dark')).toBe(theme === 'dark');
        expect(screen.getByRole('status')).toHaveTextContent(getLegacyFontNotice('tr'));
        expect(screen.getByRole('button', { name: ui.fontAmiri })).toHaveAttribute('aria-pressed', 'true');
    });
    it.each(LANGUAGES.map(language => language.code))('explains fallback in %s with the right direction', language => {
        localStorage.setItem('quran-app-language', language);
        mount();
        expect(screen.getByRole('status')).toHaveTextContent(getLegacyFontNotice(language));
        expect(screen.getByRole('status')).toHaveAttribute('dir', language === 'ar' || language === 'ur' ? 'rtl' : 'ltr');
    });
});
