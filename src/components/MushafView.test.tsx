import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { MushafView } from './MushafView';
import { useAudioStore } from '../store/audioStore';
import { useReadingStore } from '../store/readingStore';

const fixtures = vi.hoisted(() => ({
    quranData: [{
        id: 1, name_turkish: 'Fixture', name_arabic: 'Fixture', verse_count: 2,
        ayahs: [
            { id: 1, surah_id: 1, ayah_number: 1, page: 1, text_arabic: '', text_meal: '' },
            { id: 2, surah_id: 1, ayah_number: 2, page: 2, text_arabic: '', text_meal: '' },
        ],
    }],
}));

vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => ({ quranData: fixtures.quranData }) }));
vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('./MushafTranslationPanel', () => ({ MushafTranslationPanel: () => null }));
vi.mock('./MushafTextView', () => ({
    MushafTextView: ({ initialPage, onPageChange, onManualPageChange }: {
        initialPage: number; onPageChange: (page: number) => void; onManualPageChange?: () => void;
    }) => <>
        <output data-testid="page">{initialPage}</output>
        <button onClick={() => { onManualPageChange?.(); onPageChange(3); }}>Turn page</button>
    </>,
}));

describe('Mushaf audio following', () => {
    beforeEach(() => {
        useAudioStore.setState({ currentSurahId: 1, currentAyahId: 1, currentAyahNumber: 1, isPlaying: false });
        useReadingStore.setState({ lastRead: null, readingMarker: null });
    });
    afterEach(cleanup);

    const open = () => render(<MemoryRouter><MushafView surahId={1} /></MemoryRouter>);

    it('respects an explicit resume page while audio is playing elsewhere', () => {
        useAudioStore.setState({ isPlaying: true });
        render(<MemoryRouter><MushafView surahId={1} initialPage={7} followAudioInitially={false} /></MemoryRouter>);
        expect(screen.getByTestId('page')).toHaveTextContent('7');
    });

    it('allows page turns while audio is paused', () => {
        open();
        fireEvent.click(screen.getByText('Turn page'));
        expect(screen.getByTestId('page')).toHaveTextContent('3');
    });

    it('preserves the restored reading position when paused audio points elsewhere', () => {
        useReadingStore.setState({ lastRead: { surahId: 1, ayahId: 0, ayahNumber: 2, surahName: 'Fixture', page: 3, manual: true } });
        open();
        expect(screen.getByTestId('page')).toHaveTextContent('3');
    });

    it('follows playing ayahs until the reader turns a page and can be enabled again', () => {
        useAudioStore.setState({ isPlaying: true });
        open();
        act(() => useAudioStore.setState({ currentAyahId: 2, currentAyahNumber: 2 }));
        expect(screen.getByTestId('page')).toHaveTextContent('2');
        fireEvent.click(screen.getByText('Turn page'));
        expect(screen.getByTestId('page')).toHaveTextContent('3');
        act(() => useAudioStore.setState({ currentAyahId: 1, currentAyahNumber: 1 }));
        expect(screen.getByTestId('page')).toHaveTextContent('3');
        const follow = screen.getByRole('button', { name: 'Sesi takip et' });
        expect(follow).toHaveAttribute('aria-pressed', 'false');
        fireEvent.click(follow);
        expect(screen.getByTestId('page')).toHaveTextContent('1');
        expect(follow).toHaveAttribute('aria-pressed', 'true');
    });
});
