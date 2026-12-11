import { StrictMode } from 'react';
import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPLASH_FADE_MS, SPLASH_HOLD_MS, SplashScreen } from './SplashScreen';
import { LANGUAGES } from '../context/LanguageContext';
import { getBrandCopy, getBrandDirection } from '../i18n/brand';

describe('modern navy launch', () => {
    beforeEach(() => { vi.useFakeTimers(); });
    afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

    it('shows the approved local emblem and completes once after the short fade', () => {
        const done = vi.fn();
        const { container } = render(<StrictMode><SplashScreen onComplete={done} /></StrictMode>);
        expect(screen.getByRole('status')).toHaveAttribute('lang', 'tr');
        expect(container.querySelector('img')).toHaveAttribute('src', './logo.svg?brand=modern-20261210');
        expect(container.querySelector('img')).toHaveAttribute('alt', '');
        act(() => { vi.advanceTimersByTime(SPLASH_HOLD_MS); });
        expect(screen.getByRole('status')).toHaveClass('brand-splash--exiting');
        expect(done).not.toHaveBeenCalled();
        act(() => { vi.advanceTimersByTime(SPLASH_FADE_MS); });
        expect(done).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('status')).toBeNull();
        act(() => { vi.runAllTimers(); });
        expect(done).toHaveBeenCalledTimes(1);
    });

    it.each([100, SPLASH_HOLD_MS + 50])('cancels all timers when unmounted at %d ms', time => {
        const done = vi.fn();
        const { unmount } = render(<SplashScreen onComplete={done} />);
        act(() => { vi.advanceTimersByTime(time); });
        unmount();
        expect(vi.getTimerCount()).toBe(0);
        act(() => { vi.runAllTimers(); });
        expect(done).not.toHaveBeenCalled();
    });

    it('uses the latest callback without restarting the launch timer', () => {
        const first = vi.fn(), latest = vi.fn();
        const { rerender } = render(<SplashScreen onComplete={first} />);
        act(() => { vi.advanceTimersByTime(800); });
        rerender(<SplashScreen onComplete={latest} language="en" />);
        act(() => { vi.advanceTimersByTime(450); });
        expect(first).not.toHaveBeenCalled();
        expect(latest).toHaveBeenCalledTimes(1);
    });

    it('skips animation/wait for reduced motion, including StrictMode', () => {
        const original = window.matchMedia;
        vi.spyOn(window, 'matchMedia').mockImplementation(query => ({ ...original(query), matches: true }));
        const done = vi.fn();
        render(<StrictMode><SplashScreen onComplete={done} /></StrictMode>);
        expect(done).toHaveBeenCalledTimes(1);
        expect(screen.queryByRole('status')).toBeNull();
        expect(vi.getTimerCount()).toBe(0);
    });

    it('cleans the media listener and finishes if reduced motion is enabled during launch', () => {
        const original = window.matchMedia('(prefers-reduced-motion: reduce)');
        const query = { ...original, matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() };
        vi.spyOn(window, 'matchMedia').mockReturnValue(query);
        const done = vi.fn();
        const { unmount } = render(<SplashScreen onComplete={done} />);
        query.matches = true;
        act(() => { query.addEventListener.mock.calls[0][1](); });
        expect(done).toHaveBeenCalledTimes(1);
        expect(vi.getTimerCount()).toBe(0);
        unmount();
        expect(query.removeEventListener).toHaveBeenCalledWith('change', query.addEventListener.mock.calls[0][1]);
    });

    it.each(LANGUAGES)('has launch/store copy and correct direction for $code', ({ code }) => {
        render(<SplashScreen onComplete={vi.fn()} language={code} />);
        const copy = getBrandCopy(code);
        expect(copy.headline).toHaveLength(2);
        expect(copy.subtitle).toHaveLength(2);
        expect(copy.tagline.trim()).not.toBe('');
        expect(screen.getByText(copy.tagline)).toBeInTheDocument();
        expect(screen.getByRole('status')).toHaveAttribute('dir', getBrandDirection(code));
        expect(screen.getByRole('heading')).toHaveAttribute('dir', 'ltr');
    });
});
