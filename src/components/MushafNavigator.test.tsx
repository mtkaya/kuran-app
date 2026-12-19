import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MushafNavigator } from './MushafNavigator';

vi.mock('../context/LanguageContext', () => ({ useLanguage: () => ({ currentLanguage: 'tr' }) }));
vi.mock('../hooks/useQuranData', () => ({ useQuranData: () => ({ quranData: [
    { id: 1, name_turkish: 'First fixture', name_arabic: '', verse_count: 7, ayahs: [] },
    { id: 114, name_turkish: 'Final fixture', name_arabic: '', verse_count: 6, ayahs: [] },
] }) }));

describe('image Mushaf navigator uses edition-specific page addresses', () => {
    afterEach(cleanup);

    it('permits reaching both formerly omitted Diyanet images without exceeding the final file', () => {
        const onPageChange = vi.fn();
        render(<MushafNavigator isOpen onClose={vi.fn()} currentPage={604} onPageChange={onPageChange} pageCount={606} />);
        expect(screen.getByRole('slider', { name: 'Sayfa' })).toHaveAttribute('max', '606');
        fireEvent.change(screen.getByRole('slider', { name: 'Sayfa' }), { target: { value: '606' } });
        expect(onPageChange).toHaveBeenLastCalledWith(606);
        fireEvent.click(screen.getByRole('button', { name: '+10' }));
        expect(onPageChange).toHaveBeenLastCalledWith(606);
    });

    it('uses the supplied verified resolver for sure and juz jumps, without a delayed override', () => {
        const onPageChange = vi.fn(), resolve = vi.fn(() => 606);
        render(<MushafNavigator isOpen onClose={vi.fn()} currentPage={3} onPageChange={onPageChange} pageCount={606} pageForAyah={resolve} />);
        fireEvent.click(screen.getByRole('button', { name: 'Sureler' }));
        fireEvent.click(screen.getByRole('button', { name: '114 Final fixture' }));
        expect(resolve).toHaveBeenLastCalledWith(114, 1);
        expect(onPageChange).toHaveBeenLastCalledWith(606);
        fireEvent.click(screen.getByRole('button', { name: 'Cüzler' }));
        fireEvent.click(screen.getByRole('button', { name: /30/ }));
        expect(resolve).toHaveBeenLastCalledWith(78, 1);
    });
});
