import { beforeEach, afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SettingsPanel } from './SettingsPanel';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { clearAllData } from '../storage/storage';
import { getAppUiStrings } from '../i18n/appUi';
import { INTRO_REPLAY_EVENT } from '../utils/intro';
import type { LanguageCode } from '../context/LanguageContext';

const state = vi.hoisted(() => ({ language: 'en' as LanguageCode, getInfo: vi.fn(async () => ({ name: 'Quran iPad Test', id: 'test.bundle.only', version: '1.0.10', build: '18' })) }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: state.language, setLanguage: vi.fn() }), LANGUAGES: [] }));
vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true } }));
vi.mock('@capacitor/app', () => ({ App: { getInfo: state.getInfo } }));
vi.mock('./PersistenceNotice', () => ({ PersistenceNotice: () => null }));
beforeEach(() => {
    clearAllData(); localStorage.clear(); useSettingsStore.setState(DEFAULT_SETTINGS);
    useSettingsStore.getState().setHasSeenTutorial(true); state.getInfo.mockClear();
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); clearAllData(); });

describe('inspectable native version and non-destructive introduction replay', () => {
    it.each(['tr', 'en', 'de', 'fr', 'zh', 'ar', 'id', 'ur', 'bn'] as LanguageCode[])('shows native build and replay action in %s without resetting data', async language => {
        state.language = language; const labels = getAppUiStrings(language);
        const before = localStorage.getItem('kuran-app-data'), close = vi.fn(), dispatch = vi.spyOn(window, 'dispatchEvent');
        render(<SettingsPanel isOpen onClose={close} />);
        expect(await screen.findByText(`${labels.version} 1.0.10 (18) · Quran iPad Test`)).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: labels.replayIntro }));
        expect(close).toHaveBeenCalledOnce();
        expect(dispatch).toHaveBeenCalledWith(expect.objectContaining({ type: INTRO_REPLAY_EVENT }));
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
        expect(useSettingsStore.getState().hasSeenTutorial).toBe(true);
    });
    it('does not request native app information while settings are closed', () => {
        render(<SettingsPanel isOpen={false} onClose={vi.fn()} />);
        expect(state.getInfo).not.toHaveBeenCalled();
    });
});
