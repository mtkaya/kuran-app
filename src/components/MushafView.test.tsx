import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MushafView } from './MushafView';
import { getQuranDataAsync } from '../data/quran';
import type { Surah } from '../types';
import type { LanguageCode } from '../context/LanguageContext';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';
import { useSettingsStore } from '../store/settingsStore';
import { useNotesStore } from '../store/notesStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { DEFAULT_SETTINGS } from '../storage/types';
import { clearAllData, hasPendingChanges, retryPendingChanges } from '../storage/storage';
import { getUIStrings } from '../i18n/strings';

const fixture = vi.hoisted(() => ({ quranData: [] as Surah[], language: 'tr' as LanguageCode,
    isLoading: false, error: null as Error | null, retry: vi.fn() }));
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => fixture }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: fixture.language }) }));
vi.mock('./ContentPanel', () => ({ ContentPanel: () => <p>Tefsir panel</p> }));
let corpus: Surah[];
const play = vi.fn(), pause = vi.fn(), resume = vi.fn(), onSelect = vi.fn(), onMessage = vi.fn();
const audioInitial = useAudioStore.getState();
const ui = getUIStrings('tr');
beforeAll(async () => { corpus = await getQuranDataAsync('tr'); });
beforeEach(() => {
    clearAllData(); localStorage.clear(); vi.clearAllMocks();
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 390, writable: true });
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 844, writable: true });
    Element.prototype.scrollTo = vi.fn();
    fixture.quranData = corpus; fixture.language = 'tr'; fixture.isLoading = false; fixture.error = null;
    useSettingsStore.setState({ ...DEFAULT_SETTINGS, digitalArabicFont: undefined, readingMode: 'digital' });
    useNotesStore.setState({ notes: [] }); useBookmarkStore.setState({ bookmarks: [] });
    useReadingStore.setState({ lastRead: null, readingMarker: null });
    useAudioStore.setState({ ...audioInitial, play, pause, resume, currentSurahId: null,
        currentAyahId: null, currentAyahNumber: null, isPlaying: false, isLoading: false, surahName: '' });
    document.documentElement.classList.remove('dark');
});
afterEach(() => { cleanup(); vi.restoreAllMocks(); useAudioStore.setState(audioInitial); retryPendingChanges(); clearAllData(); });
function mount(overrides = {}) {
    const props = { surahId: 2, initialPage: 7, initialAyahId: corpus[1].ayahs[45].id,
        followAudioInitially: false, onAyahSelect: onSelect, onMessage, ...overrides };
    return render(<MemoryRouter><MushafView {...props} /></MemoryRouter>);
}
const page = () => document.querySelector('.digital-reader');
const controls = () => within(screen.getByRole('navigation', { name: 'Okuyucu kontrolleri' }));
const verse = (number: number) => screen.getByRole('button', { name: new RegExp(`Bakara Ayet ${number} · Meal$`) });
function jump(number: string) {
    fireEvent.click(screen.getByRole('button', { name: 'Sayfaya git' }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Sayfa' }), { target: { value: number } });
    fireEvent.click(screen.getByRole('button', { name: 'Git' }));
}

describe('digital Mushaf approved layout and text integrity', () => {
    it('uses the bundled digital font by default and honors an explicit choice without changing any verse', () => {
        const { container } = mount();
        const originals = [...container.querySelectorAll('.digital-arabic')].map(element => element.textContent);
        expect(page()).toHaveStyle({ '--digital-arabic-font': "'Scheherazade New', 'Amiri Quran', serif" });
        act(() => useSettingsStore.setState({ digitalArabicFont: 'Amiri Quran' }));
        expect(page()).toHaveStyle({ '--digital-arabic-font': "'Amiri Quran', serif" });
        expect([...container.querySelectorAll('.digital-arabic')].map(element => element.textContent)).toEqual(originals);
    });
    it('renders every original Arabic string on the page, without an external text API or word splitting', () => {
        const snapshot = JSON.stringify(corpus);
        const fetch = vi.spyOn(globalThis, 'fetch');
        mount();
        const originals = corpus.flatMap(surah => surah.ayahs).filter(ayah => ayah.page === 7);
        const rendered = [...document.querySelectorAll('.digital-arabic')].map(element => element.textContent);
        expect(rendered).toEqual(originals.map(ayah => ayah.text_arabic));
        expect(JSON.stringify(corpus)).toBe(snapshot);
        expect(controls().getAllByRole('button')).toHaveLength(5);
        expect(document.querySelectorAll('.digital-end')).toHaveLength(originals.length);
        expect(fetch).not.toHaveBeenCalled();
    });
    it('shows the reviewed 45–46 meal exactly once and keeps both Arabic verse targets independent', () => {
        mount();
        expect(screen.getAllByText(corpus[1].ayahs[44].text_meal, { exact: true })).toHaveLength(1);
        expect(document.querySelectorAll('[data-translation-range="2:45–46"]')).toHaveLength(1);
        fireEvent.click(verse(45));
        expect(verse(45)).toHaveAttribute('aria-pressed', 'true');
        expect(document.querySelector('section[data-passage-range="2:45–46"] details')).toHaveAttribute('open');
        fireEvent.click(verse(46));
        expect(verse(46)).toHaveAttribute('aria-pressed', 'true');
        expect(play).not.toHaveBeenCalled();
        expect(onSelect).toHaveBeenLastCalledWith(corpus[1].ayahs[45]);
    });
    it('moves meals between inline disclosure and tablet sidebar without duplicating them on rotation', () => {
        mount(); fireEvent.click(verse(46));
        act(() => { window.innerWidth = 1180; window.innerHeight = 820; window.dispatchEvent(new Event('resize')); });
        expect(screen.getByRole('complementary', { name: ui.pageTranslation })).toBeInTheDocument();
        expect(document.querySelector('details')).toBeNull();
        expect(screen.getAllByText(corpus[1].ayahs[44].text_meal, { exact: true })).toHaveLength(1);
        act(() => { window.innerWidth = 820; window.innerHeight = 1180; window.dispatchEvent(new Event('resize')); });
        expect(screen.queryByRole('complementary')).toBeNull();
        expect(document.querySelector('section[data-passage-range="2:45–46"] details')).toHaveAttribute('open');
        expect(verse(46)).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getAllByText(corpus[1].ayahs[44].text_meal, { exact: true })).toHaveLength(1);
    });
    it('plays/resumes the selected original ayah, not the shared range start', () => {
        mount(); fireEvent.click(verse(46)); fireEvent.click(controls().getByRole('button', { name: ui.playAyah }));
        expect(play).toHaveBeenCalledWith(2, 53, 46, corpus[1].name_turkish, 286);
        act(() => useAudioStore.setState({ currentSurahId: 2, currentAyahId: 53, currentAyahNumber: 46 }));
        fireEvent.click(controls().getByRole('button', { name: ui.playAyah })); expect(resume).toHaveBeenCalledOnce();
        act(() => useAudioStore.setState({ isPlaying: true }));
        fireEvent.click(controls().getByRole('button', { name: ui.pause })); expect(pause).toHaveBeenCalledOnce();
    });
    it('keeps a requested resume page while audio is playing elsewhere', () => {
        const audio = corpus[1].ayahs.find(ayah => ayah.page === 8)!;
        useAudioStore.setState({ currentSurahId: 2, currentAyahId: audio.id, currentAyahNumber: audio.ayah_number, isPlaying: true });
        mount(); expect(page()).toHaveAttribute('data-page', '7');
    });
    it('follows playing ayahs, suspends on manual page turns through pause/resume, and follows on request', () => {
        const audio = corpus[1].ayahs.find(ayah => ayah.page === 8)!;
        useAudioStore.setState({ currentSurahId: 2, currentAyahId: 53, currentAyahNumber: 46, isPlaying: true });
        mount({ followAudioInitially: true });
        act(() => useAudioStore.setState({ currentAyahId: audio.id, currentAyahNumber: audio.ayah_number }));
        expect(page()).toHaveAttribute('data-page', '8');
        fireEvent.click(controls().getByRole('button', { name: 'Sonraki sayfa' }));
        expect(page()).toHaveAttribute('data-page', '9');
        act(() => useAudioStore.setState({ isPlaying: false })); act(() => useAudioStore.setState({ isPlaying: true }));
        expect(page()).toHaveAttribute('data-page', '9');
        fireEvent.click(controls().getByRole('button', { name: 'Diğer' }));
        fireEvent.click(screen.getByRole('button', { name: 'Okunan ayeti takip et' }));
        expect(page()).toHaveAttribute('data-page', '8');
    });
    it('restores the saved page when no explicit page was requested and paused audio points elsewhere', () => {
        useReadingStore.setState({ lastRead: { surahId: 2, ayahId: 0, ayahNumber: 46, surahName: corpus[1].name_turkish, page: 7, manual: true } });
        useAudioStore.setState({ currentSurahId: 2, currentAyahId: 100, currentAyahNumber: 93 });
        mount({ initialPage: undefined }); expect(page()).toHaveAttribute('data-page', '7');
    });
    it('saves automatic progress separately from a fixed marker at verse 46', () => {
        mount(); fireEvent.click(verse(46)); fireEvent.click(controls().getByRole('button', { name: 'Buraya sabit işaret koy' }));
        const fixed = useReadingStore.getState().readingMarker;
        expect(fixed).toMatchObject({ ayahId: 53, ayahNumber: 46, page: 7, readingMode: 'digital', manual: true });
        fireEvent.click(controls().getByRole('button', { name: 'Sonraki sayfa' }));
        expect(useReadingStore.getState().lastRead?.page).toBe(8);
        expect(useReadingStore.getState().readingMarker).toEqual(fixed);
        fireEvent.click(controls().getByRole('button', { name: 'Önceki sayfa' })); fireEvent.click(verse(46));
        fireEvent.click(controls().getByRole('button', { name: 'Sabit işareti kaldır' })); expect(useReadingStore.getState().readingMarker).toBeNull();
    });
    it('edits an existing note on 46 without duplicating it or assigning it to 45', () => {
        useNotesStore.getState().addNote(2, 53, 46, corpus[1].name_turkish, 'Personal note');
        const id = useNotesStore.getState().notes[0].id;
        mount(); fireEvent.click(verse(46)); fireEvent.click(controls().getByRole('button', { name: 'Diğer' }));
        fireEvent.click(screen.getByRole('button', { name: ui.editNote }));
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Updated personal note' } });
        fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
        expect(useNotesStore.getState().notes).toEqual([expect.objectContaining({ id, ayahId: 53, ayahNumber: 46, content: 'Updated personal note' })]);
    });
    it('does not claim a note was saved when persistence fails', () => {
        mount(); vi.spyOn(console, 'error').mockImplementation(() => {});
        vi.spyOn(localStorage, 'setItem').mockImplementation(() => { throw new DOMException('full', 'QuotaExceededError'); });
        fireEvent.click(controls().getByRole('button', { name: 'Diğer' })); fireEvent.click(screen.getByRole('button', { name: ui.addNote }));
        fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Pending personal note' } }); fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
        expect(useNotesStore.getState().notes[0].content).toBe('Pending personal note'); expect(hasPendingChanges()).toBe(true);
        expect(onMessage).not.toHaveBeenCalledWith(ui.noteSaved);
    });
    it.each([1, 604])('clamps navigation at page %i and never renders beyond the corpus', number => {
        mount({ surahId: number === 1 ? 1 : 114, initialPage: number, initialAyahId: undefined });
        expect(controls().getByRole('button', { name: number === 1 ? 'Önceki sayfa' : 'Sonraki sayfa' })).toBeDisabled();
        expect(page()).toHaveAttribute('data-page', String(number));
    });
    it('rejects invalid page input, closes with native Back, and navigates immediately to page 604', () => {
        mount(); jump('605'); expect(screen.getByRole('alert')).toHaveTextContent('1–604');
        expect(page()).toHaveAttribute('data-page', '7');
        const back = new Event('kuran-native-back', { cancelable: true }); act(() => { window.dispatchEvent(back); });
        expect(back.defaultPrevented).toBe(true); expect(screen.queryByRole('dialog')).toBeNull();
        jump('604'); expect(page()).toHaveAttribute('data-page', '604'); expect(screen.queryByRole('dialog')).toBeNull();
    });
    it('preserves text through light/dark changes and respects the chosen text sizes', () => {
        mount(); const original = [...document.querySelectorAll('.digital-arabic')].map(element => element.textContent);
        fireEvent.click(screen.getByRole('button', { name: ui.darkMode })); expect(document.documentElement).toHaveClass('dark');
        fireEvent.click(screen.getByRole('button', { name: ui.lightMode })); expect(document.documentElement).not.toHaveClass('dark');
        act(() => useSettingsStore.setState({ arabicFontSize: 48, mealFontSize: 28 }));
        expect((page() as HTMLElement).style.getPropertyValue('--digital-arabic-size')).toBe('48px');
        expect((page() as HTMLElement).style.getPropertyValue('--digital-meal-size')).toBe('28px');
        expect([...document.querySelectorAll('.digital-arabic')].map(element => element.textContent)).toEqual(original);
    });
    it('keeps horizontal page swipes but ignores vertical scrolling and suppresses a post-swipe verse click', () => {
        mount(); const surface = screen.getByRole('main');
        fireEvent.touchStart(surface, { touches: [{ clientX: 200, clientY: 100 }] });
        fireEvent.touchEnd(surface, { touches: [], changedTouches: [{ clientX: 180, clientY: 300 }] });
        expect(page()).toHaveAttribute('data-page', '7');
        fireEvent.touchStart(surface, { touches: [{ clientX: 250, clientY: 100 }] });
        fireEvent.touchEnd(surface, { touches: [], changedTouches: [{ clientX: 80, clientY: 105 }] });
        expect(page()).toHaveAttribute('data-page', '8');
        const first = document.querySelector<HTMLButtonElement>('.digital-verse-button')!;
        fireEvent.click(first); expect(document.querySelector('details[open]')).toBeNull();
        expect(play).not.toHaveBeenCalled();
    });
    it('pinches to reflow text without turning a page or triggering a verse click', () => {
        mount(); const surface = screen.getByRole('main');
        fireEvent.touchStart(surface, { touches: [{ clientX: 30, clientY: 100 }, { clientX: 130, clientY: 100 }] });
        fireEvent.touchMove(surface, { touches: [{ clientX: 30, clientY: 100 }, { clientX: 180, clientY: 100 }] });
        fireEvent.touchEnd(surface, { touches: [], changedTouches: [{ clientX: 180, clientY: 100 }] });
        expect(page()).toHaveAttribute('data-page', '7');
        expect((page() as HTMLElement).style.getPropertyValue('--digital-arabic-size')).toBe('42px');
        fireEvent.click(verse(46)); expect(document.querySelector('details[open]')).toBeNull();
    });
    it('does not save guessed progress while data is loading or failed, and exposes retry', () => {
        fixture.quranData = []; fixture.isLoading = true;
        const saved = { surahId: 2, ayahId: 53, ayahNumber: 46, surahName: corpus[1].name_turkish, page: 7 };
        useReadingStore.setState({ lastRead: saved });
        const view = mount(); expect(screen.getByRole('status')).toHaveTextContent(ui.loading);
        fixture.isLoading = false; fixture.error = new Error('offline');
        view.rerender(<MemoryRouter><MushafView surahId={2} initialPage={7} /></MemoryRouter>);
        fireEvent.click(screen.getByRole('button', { name: ui.retry })); expect(fixture.retry).toHaveBeenCalledOnce();
        expect(useReadingStore.getState().lastRead).toEqual(saved);
    });
});
