import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TutorialOverlay } from './TutorialOverlay';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { clearAllData } from '../storage/storage';
import { getReadingCenterStrings } from '../i18n/readingCenter';

vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
beforeEach(() => { clearAllData(); localStorage.clear(); useSettingsStore.setState(DEFAULT_SETTINGS); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); clearAllData(); });

describe('updated first-run introduction', () => {
    it('does not replay for existing users who already completed the introduction', () => {
        useSettingsStore.setState({ hasSeenTutorial: true }); render(<TutorialOverlay />);
        expect(screen.queryByRole('dialog')).toBeNull();
    });
    it('introduces the reading centre, fixed marker and file backup in the current language', () => {
        const s = getReadingCenterStrings('tr'); render(<TutorialOverlay />);
        expect(screen.getByRole('dialog', { name: s.title })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Sonraki' })); expect(screen.getByRole('dialog', { name: s.fixedMarker })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Sonraki' })); expect(screen.getByRole('dialog', { name: s.backupTitle })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: s.start })); expect(useSettingsStore.getState().hasSeenTutorial).toBe(true);
        expect(screen.queryByRole('dialog')).toBeNull();
    });
    it('can be dismissed with Escape without any delayed write after unmount', () => {
        render(<TutorialOverlay />); fireEvent.keyDown(document, { key: 'Escape' });
        expect(useSettingsStore.getState().hasSeenTutorial).toBe(true); expect(screen.queryByRole('dialog')).toBeNull();
    });
    it('consumes native Back instead of navigating underneath the introduction', () => {
        render(<TutorialOverlay />); const event = new Event('kuran-native-back', { cancelable: true });
        act(() => { window.dispatchEvent(event); }); expect(event.defaultPrevented).toBe(true);
        expect(useSettingsStore.getState().hasSeenTutorial).toBe(true);
    });
});
