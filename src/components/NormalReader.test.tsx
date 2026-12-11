import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { NormalReader, resolveReaderTarget } from './NormalReader';
import { getQuranDataAsync } from '../data/quran';
import { Surah } from '../types';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { useNotesStore } from '../store/notesStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { getUIStrings } from '../i18n/strings';
import { buildReadingPassages, copyPassageText } from '../utils/readingPassages';
import { clearAllData, hasPendingChanges, retryPendingChanges } from '../storage/storage';

vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('./VerseCardSheet', () => ({ VerseCardSheet: () => null }));
vi.mock('./ContentPanel', () => ({ ContentPanel: () => <div>Tefsir panel</div> }));

let data: Surah[];
const ui = getUIStrings('tr');
const onSelect = vi.fn(), play = vi.fn(), pause = vi.fn(), resume = vi.fn();
const onMessage = vi.fn();
const scrollIntoView = vi.fn();
const disconnect = vi.fn();
const originalObserver = globalThis.IntersectionObserver;
const originalFonts = Object.getOwnPropertyDescriptor(document, 'fonts');
let observerCallback: IntersectionObserverCallback;
beforeAll(async () => { data = await getQuranDataAsync('tr'); });
beforeEach(() => {
    clearAllData();
    localStorage.clear();
    vi.clearAllMocks();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390 });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 884 });
    Element.prototype.scrollIntoView = scrollIntoView;
    useSettingsStore.setState({ ...DEFAULT_SETTINGS, digitalArabicFont: undefined });
    useBookmarkStore.setState({ bookmarks: [] });
    useNotesStore.setState({ notes: [] });
    useReadingStore.setState({ lastRead: null, readingMarker: null });
    useAudioStore.setState({ currentSurahId: null, currentAyahId: null, isPlaying: false, isLoading: false,
        surahName: '', memorization: null, play, pause, resume });
    globalThis.IntersectionObserver = class {
        constructor(callback: IntersectionObserverCallback) { observerCallback = callback; }
        observe = vi.fn(); disconnect = disconnect;
    } as unknown as typeof IntersectionObserver;
});
afterEach(() => { cleanup(); globalThis.IntersectionObserver = originalObserver; vi.useRealTimers();
    if (originalFonts) Object.defineProperty(document, 'fonts', originalFonts);
    else Reflect.deleteProperty(document, 'fonts');
    vi.restoreAllMocks(); retryPendingChanges(); clearAllData(); });
function mount(number = 2, target = '?ayah=45') {
    return render(<MemoryRouter initialEntries={[`/surah/${number}${target}`]}>
        <NormalReader surah={data[number - 1]} surahs={data} corpusVersion={0} onSelect={onSelect}
            onSettings={vi.fn()} onMemorization={vi.fn()} onMessage={onMessage} />
    </MemoryRouter>);
}
const controls = () => within(screen.getByRole('navigation', { name: 'Okuyucu kontrolleri' }));

describe('compact reader navigation and individual actions', () => {
    it.each([false, true])('keeps the entry ayah anchored while the local font is pending, failure=%s', async failure => {
        vi.useFakeTimers();
        let complete!: () => void;
        const load = vi.fn(() => new Promise<FontFace[]>((resolve, reject) => {
            complete = () => failure ? reject(new Error('font unavailable')) : resolve([]);
        }));
        Object.defineProperty(document, 'fonts', { configurable: true, value: { load } });
        const { container } = mount(2, '?ayah=46');
        expect(load).toHaveBeenCalledWith('28px "Scheherazade New"', data[1].ayahs[45].text_arabic);
        act(() => vi.advanceTimersByTime(250));
        const entries = [{ target: container.querySelector('#ayah-52')!, isIntersecting: true }] as IntersectionObserverEntry[];
        act(() => observerCallback(entries, {} as IntersectionObserver));
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(46);
        scrollIntoView.mockClear();
        await act(async () => { complete(); await Promise.resolve(); });
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' });
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[45]);
    });
    it('does not undo manual scrolling when a delayed font arrives', async () => {
        vi.useFakeTimers();
        let complete!: () => void;
        Object.defineProperty(document, 'fonts', { configurable: true, value: { load: () => new Promise<FontFace[]>(resolve => { complete = () => resolve([]); }) } });
        const { container } = mount(2, '?ayah=46');
        act(() => vi.advanceTimersByTime(250));
        fireEvent.wheel(screen.getByRole('main'));
        const entries = [{ target: container.querySelector('#ayah-52')!, isIntersecting: true }] as IntersectionObserverEntry[];
        act(() => observerCallback(entries, {} as IntersectionObserver));
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(45);
        scrollIntoView.mockClear();
        await act(async () => { complete(); await Promise.resolve(); });
        expect(scrollIntoView).not.toHaveBeenCalled();
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(45);
    });
    it('ignores an old font load after the reader unmounts', async () => {
        let complete!: () => void;
        Object.defineProperty(document, 'fonts', { configurable: true, value: { load: () => new Promise<FontFace[]>(resolve => { complete = () => resolve([]); }) } });
        const { unmount } = mount();
        unmount();
        scrollIntoView.mockClear();
        await act(async () => { complete(); await Promise.resolve(); });
        expect(scrollIntoView).not.toHaveBeenCalled();
    });
    it('uses the new local digital font without altering either original ayah or repeating the shared meal', () => {
        const { container } = mount();
        const passage = container.querySelector('[data-ayah-number="45"]')!.closest('.reader-passage')!;
        expect(container.querySelector('.reader-shell')?.getAttribute('style')).toContain("'Scheherazade New', 'Amiri Quran', serif");
        expect([...passage.querySelectorAll('.reader-arabic')].map(el => el.textContent))
            .toEqual(data[1].ayahs.slice(44, 46).map(ayah => ayah.text_arabic));
        expect(passage.querySelectorAll('.reader-meal')).toHaveLength(1);
        expect(passage.querySelector('.reader-meal')?.textContent).toBe(data[1].ayahs[44].text_meal);
        act(() => useSettingsStore.getState().setDigitalArabicFont('Amiri Quran'));
        expect(container.querySelector('.reader-shell')?.getAttribute('style')).toContain("'Amiri Quran', serif");
        expect(useSettingsStore.getState().arabicFont).toBe('Amiri Quran');
        expect(useSettingsStore.getState().theme).toBe('system');
    });
    it('does not claim that a note was saved when persistence failed', () => {
        mount(2, '?ayah=46');
        vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
        fireEvent.click(controls().getByRole('button', { name: 'Diğer' }));
        fireEvent.click(screen.getByRole('button', { name: ui.addNote }));
        fireEvent.change(screen.getByPlaceholderText('Bu ayet hakkında notunuzu yazın...'), { target: { value: 'Pending personal note' } });
        fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
        expect(useNotesStore.getState().notes[0].content).toBe('Pending personal note');
        expect(hasPendingChanges()).toBe(true);
        expect(onMessage).not.toHaveBeenCalledWith(ui.noteSaved);
    });
    it('restores query/hash/saved ayahs without confusing global and local IDs', () => {
        const surah = data[1];
        expect(resolveReaderTarget(surah, '?ayah=46', '#ayah-52').id).toBe(53);
        expect(resolveReaderTarget(surah, '', '#ayah-53').ayah_number).toBe(46);
        useReadingStore.setState({ lastRead: { surahId: 2, ayahId: 54, ayahNumber: 47, surahName: 'Bakara' } });
        expect(resolveReaderTarget(surah, '?ayah=9999', '#invalid').ayah_number).toBe(47);
        expect(resolveReaderTarget(data[113], '?ayah=0', '#ayah-53').ayah_number).toBe(1);
    });

    it('keeps one five-action toolbar and selects each member independently without starting audio', async () => {
        mount();
        await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
        expect(controls().getAllByRole('button')).toHaveLength(5);
        expect(screen.getByRole('heading', { name: 'Bakara' }).parentElement).toHaveTextContent('45 / 286');
        fireEvent.click(controls().getByRole('button', { name: ui.nextAyah }));
        expect(screen.getByRole('heading', { name: 'Bakara' }).parentElement).toHaveTextContent('46 / 286');
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[45]);
        expect(play).not.toHaveBeenCalled();
        fireEvent.click(controls().getByRole('button', { name: ui.playAyah }));
        expect(play).toHaveBeenCalledWith(2, 53, 46, 'Bakara', 286);
    });

    it('separates the fixed flag, automatic progress and ordinary bookmarks', async () => {
        const manual = { surahId: 1, ayahId: 2, ayahNumber: 2, surahName: 'Fatiha', manual: true, page: 1, markerX: 22, markerY: 55 };
        useReadingStore.setState({ readingMarker: manual });
        mount(2, '?ayah=46');
        await waitFor(() => expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(46));
        expect(useReadingStore.getState().readingMarker).toEqual(manual);
        fireEvent.click(controls().getByRole('button', { name: 'Buraya sabit işaret koy' }));
        expect(useReadingStore.getState().readingMarker).toMatchObject({ surahId: 2, ayahId: 53, ayahNumber: 46, readingMode: 'normal' });
        expect(useBookmarkStore.getState().bookmarks).toEqual([]);
        fireEvent.click(controls().getByRole('button', { name: ui.nextAyah }));
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(47);
        expect(useReadingStore.getState().readingMarker?.ayahNumber).toBe(46);
        fireEvent.click(controls().getByRole('button', { name: ui.prevAyah }));
        fireEvent.click(controls().getByRole('button', { name: 'Diğer' }));
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: ui.addBookmark }));
        expect(useBookmarkStore.getState().bookmarks).toEqual([expect.objectContaining({ surahId: 2, ayahId: 53, ayahNumber: 46 })]);
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: ui.removeBookmark }));
        expect(useBookmarkStore.getState().bookmarks).toEqual([]);
        fireEvent.keyDown(document, { key: 'Escape' });
        fireEvent.click(controls().getByRole('button', { name: 'Sabit işareti kaldır' }));
        expect(useReadingStore.getState().readingMarker).toBeNull();
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(46);
    });

    it('writes a note against 46, never against the shared range or its first ayah', () => {
        mount(2, '?ayah=46');
        fireEvent.click(controls().getByRole('button', { name: 'Diğer' }));
        fireEvent.click(screen.getByRole('button', { name: ui.addNote }));
        expect(screen.getByText('Bakara 2:46')).toBeInTheDocument();
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Kişisel not' } });
        fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
        expect(useNotesStore.getState().notes).toEqual([expect.objectContaining({ ayahId: 53, ayahNumber: 46, content: 'Kişisel not' })]);
    });

    it.each([false, true])('copies the whole range from 46 and reports clipboard failure=%s', async failure => {
        const writeText = failure ? vi.fn().mockRejectedValue(new Error('Permission denied')) : vi.fn().mockResolvedValue(undefined);
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
        mount(2, '?ayah=46');
        fireEvent.click(controls().getByRole('button', { name: 'Diğer' }));
        fireEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: `${ui.copyVerse} · 45–46` }));
        const passage = buildReadingPassages(data[1].ayahs, 'tr').find(item => item.range?.start === 45)!;
        expect(writeText).toHaveBeenCalledWith(copyPassageText(passage, 'Bakara'));
        await waitFor(() => expect(onMessage).toHaveBeenCalledWith(failure ? 'Kopyalama başarısız' : ui.copied));
    });

    it('stops navigation at the first and final ayahs, including surah 114', () => {
        const first = mount(1, '?ayah=1');
        expect(controls().getByRole('button', { name: ui.prevAyah })).toBeDisabled();
        first.unmount();
        mount(114, '?ayah=6');
        expect(controls().getByRole('button', { name: ui.nextAyah })).toBeDisabled();
        fireEvent.click(controls().getByRole('button', { name: ui.nextAyah }));
        expect(play).not.toHaveBeenCalled();
    });

    it('focus-traps contents, shows empty results, and restores focus on Escape', () => {
        mount();
        const trigger = screen.getByRole('button', { name: 'İçindekiler' });
        trigger.focus();
        fireEvent.click(trigger);
        const dialog = screen.getByRole('dialog');
        const close = within(dialog).getByRole('button', { name: ui.close });
        const input = within(dialog).getByRole('searchbox');
        expect(close).toHaveFocus();
        fireEvent.change(input, { target: { value: 'zzzzzz' } });
        expect(within(dialog).getByText(ui.notFound)).toBeInTheDocument();
        within(dialog).getByRole('link', { name: 'Okuma merkezim' }).focus();
        fireEvent.keyDown(document, { key: 'Tab' });
        expect(close).toHaveFocus();
        fireEvent.keyDown(document, { key: 'Escape' });
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        expect(trigger).toHaveFocus();
    });

    it('follows only playing audio from the open surah, and disconnects its observer', async () => {
        const { unmount } = mount(2, '');
        await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
        scrollIntoView.mockClear();
        act(() => useAudioStore.setState({ currentSurahId: 3, currentAyahId: 300, isPlaying: true }));
        expect(scrollIntoView).not.toHaveBeenCalled();
        act(() => useAudioStore.setState({ currentSurahId: 2, currentAyahId: 53, isPlaying: false }));
        expect(scrollIntoView).not.toHaveBeenCalled();
        act(() => useAudioStore.setState({ isPlaying: true }));
        expect(scrollIntoView).toHaveBeenCalled();
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[45]);
        unmount();
        expect(disconnect).toHaveBeenCalled();
    });

    it('keeps an explicit marker target while audio advances until following is requested', async () => {
        useAudioStore.setState({ currentSurahId: 2, currentAyahId: 54, isPlaying: true });
        mount(2, '?ayah=46');
        await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[45]);
        scrollIntoView.mockClear();
        act(() => useAudioStore.setState({ currentAyahId: 55 }));
        expect(scrollIntoView).not.toHaveBeenCalled();
        fireEvent.click(controls().getByRole('button', { name: 'Diğer' }));
        fireEvent.click(screen.getByRole('button', { name: ui.followAudio }));
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[47]);
    });

    it('reanchors the selected ayah when rotating or changing font size', async () => {
        mount(2, '?ayah=46');
        await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
        scrollIntoView.mockClear();
        act(() => {
            Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1280 });
            Object.defineProperty(window, 'innerHeight', { configurable: true, value: 1024 });
            window.dispatchEvent(new Event('resize'));
        });
        expect(scrollIntoView).toHaveBeenCalledWith({ block: 'start', behavior: 'auto' });
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[45]);
        scrollIntoView.mockClear();
        act(() => useSettingsStore.setState({ arabicFontSize: 48, mealFontSize: 28 }));
        expect(scrollIntoView).toHaveBeenCalled();
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[45]);
    });

    it('does not let intermediate smooth-scroll intersections overwrite an explicit navigation target', () => {
        vi.useFakeTimers();
        const { container } = mount(2, '?ayah=45');
        act(() => vi.advanceTimersByTime(250));
        fireEvent.click(controls().getByRole('button', { name: ui.nextAyah }));
        const earlier = container.querySelector('#ayah-52')!;
        const entries = [{ target: earlier, isIntersecting: true }] as IntersectionObserverEntry[];
        act(() => observerCallback(entries, {} as IntersectionObserver));
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(46);
        expect(onSelect).toHaveBeenLastCalledWith(data[1].ayahs[45]);
        // A real manual wheel gesture interrupts navigation and resumes tracking.
        fireEvent.wheel(screen.getByRole('main'));
        act(() => observerCallback(entries, {} as IntersectionObserver));
        expect(useReadingStore.getState().lastRead?.ayahNumber).toBe(45);
    });
});
