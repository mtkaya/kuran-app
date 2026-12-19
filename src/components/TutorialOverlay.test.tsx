import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { TutorialOverlay } from './TutorialOverlay';
import { useSettingsStore } from '../store/settingsStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { clearAllData } from '../storage/storage';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { getReaderStrings } from '../i18n/readerStrings';
import type { LanguageCode } from '../context/LanguageContext';
import { INTRO_REPLAY_EVENT } from '../utils/intro';

const locale = vi.hoisted(() => ({ language: 'tr' as LanguageCode }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: locale.language }) }));
beforeEach(() => { locale.language = 'tr'; clearAllData(); localStorage.clear(); useSettingsStore.setState(DEFAULT_SETTINGS); });
afterEach(() => { cleanup(); vi.restoreAllMocks(); clearAllData(); });

describe('updated first-run introduction', () => {
    it.each(['tr', 'en', 'de', 'fr', 'zh', 'ar', 'id', 'ur', 'bn'] as LanguageCode[])('uses the approved emblem and localized steps in %s', language => {
        locale.language = language;
        const s = getReadingCenterStrings(language), labels = getReaderStrings(language);
        const { container } = render(<TutorialOverlay />);
        expect(container.querySelector('.app-welcome')).toHaveAttribute('dir', language === 'ar' || language === 'ur' ? 'rtl' : 'ltr');
        expect(container.querySelector('.brand-mark')).toHaveAttribute('src', './logo.svg?brand=modern-20261210');
        expect(screen.getByRole('dialog', { name: s.title })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: labels.next }));
        expect(screen.getByRole('dialog', { name: s.fixedMarker })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: labels.next }));
        expect(screen.getByRole('dialog', { name: s.backupTitle })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: s.start }));
        expect(useSettingsStore.getState().hasSeenTutorial).toBe(true);
        expect(JSON.parse(localStorage.getItem('kuran-app-data')!).settings.hasSeenTutorial).toBe(true);
    });
    it('does not replay for existing users who already completed the introduction', () => {
        useSettingsStore.setState({ hasSeenTutorial: true }); render(<TutorialOverlay />);
        expect(screen.queryByRole('dialog')).toBeNull();
    });
    it('can replay all three steps on request without resetting or rewriting existing saved data', () => {
        useSettingsStore.getState().setHasSeenTutorial(true);
        const before = localStorage.getItem('kuran-app-data');
        render(<TutorialOverlay />);
        act(() => { window.dispatchEvent(new Event(INTRO_REPLAY_EVENT)); });
        expect(screen.getByRole('dialog', { name: getReadingCenterStrings('tr').title })).toBeInTheDocument();
        fireEvent.click(screen.getByRole('button', { name: 'Sonraki' }));
        fireEvent.click(screen.getByRole('button', { name: 'Sonraki' }));
        fireEvent.click(screen.getByRole('button', { name: getReadingCenterStrings('tr').start }));
        expect(screen.queryByRole('dialog')).toBeNull();
        expect(useSettingsStore.getState().hasSeenTutorial).toBe(true);
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
        act(() => { window.dispatchEvent(new Event(INTRO_REPLAY_EVENT)); });
        expect(screen.getByRole('dialog', { name: getReadingCenterStrings('tr').title })).toBeInTheDocument();
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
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
