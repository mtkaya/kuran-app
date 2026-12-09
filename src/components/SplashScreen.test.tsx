import { StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { SplashScreen } from './SplashScreen';
import { getUIStrings } from '../i18n/strings';

const locale = vi.hoisted(() => ({ value: 'tr' }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: locale.value }) }));
beforeEach(() => { vi.useFakeTimers(); locale.value = 'tr'; });
afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('new opening screen', () => {
    it('uses localized app branding and a quiet accessible loading state', () => {
        render(<SplashScreen onComplete={vi.fn()} />);
        expect(screen.getByRole('heading')).toHaveTextContent(getUIStrings('tr').appTitle);
        expect(screen.getByRole('status')).toHaveTextContent(getUIStrings('tr').loading);
        expect(document.querySelector('.app-intro')).toHaveClass('reader-theme');
        expect(screen.queryByRole('img')).toBeNull();
    });
    it('finishes exactly once after the short intro/fade, including StrictMode', () => {
        const complete = vi.fn(); render(<StrictMode><SplashScreen onComplete={complete} /></StrictMode>);
        act(() => vi.advanceTimersByTime(899)); expect(complete).not.toHaveBeenCalled();
        act(() => vi.advanceTimersByTime(1)); expect(document.querySelector('.app-intro')).toHaveClass('is-leaving');
        act(() => vi.advanceTimersByTime(180)); expect(complete).toHaveBeenCalledOnce();
        act(() => vi.advanceTimersByTime(5000)); expect(complete).toHaveBeenCalledOnce();
        expect(screen.queryByRole('heading')).toBeNull();
    });
    it.each([100, 950])('cleans both timers when unmounted at %i ms', time => {
        const complete = vi.fn(); const view = render(<SplashScreen onComplete={complete} />);
        act(() => vi.advanceTimersByTime(time)); view.unmount();
        expect(vi.getTimerCount()).toBe(0); act(() => vi.runAllTimers()); expect(complete).not.toHaveBeenCalled();
    });
    it('uses the latest completion callback without restarting its timer', () => {
        const first = vi.fn(), second = vi.fn(); const view = render(<SplashScreen onComplete={first} />);
        act(() => vi.advanceTimersByTime(500)); view.rerender(<SplashScreen onComplete={second} />);
        act(() => vi.advanceTimersByTime(580)); expect(first).not.toHaveBeenCalled(); expect(second).toHaveBeenCalledOnce();
    });
    it('skips the exit animation for reduced motion', () => {
        const media = window.matchMedia(''); vi.spyOn(window, 'matchMedia').mockReturnValue({ ...media, matches: true });
        const complete = vi.fn(); render(<SplashScreen onComplete={complete} />);
        act(() => vi.advanceTimersByTime(901)); expect(complete).toHaveBeenCalledOnce();
    });
    it('supports the current RTL language instead of hard-coded English', () => {
        locale.value = 'ar'; render(<SplashScreen onComplete={vi.fn()} />);
        expect(document.querySelector('.app-intro')).toHaveAttribute('dir', 'rtl');
        expect(screen.getByRole('heading')).toHaveTextContent(getUIStrings('ar').appTitle);
    });
});
