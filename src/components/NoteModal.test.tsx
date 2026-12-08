import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { NoteModal } from './NoteModal';
describe('note dialog layering', () => {
    afterEach(cleanup);
    it('renders outside transformed reading rows and saves the full entered note', () => {
        const save = vi.fn();
        render(
            <div style={{ transform: 'translateY(0)' }}>
                <NoteModal
                    isOpen
                    onClose={vi.fn()}
                    onSave={save}
                    initialContent=""
                    surahName="Test"
                    surahId={1}
                    ayahNumber={1}
                    ayahText=""
                />
            </div>,
        );
        expect(screen.getByRole('dialog').parentElement).toBe(document.body);
        fireEvent.change(screen.getByRole('textbox'), {
            target: { value: 'Kişisel not — 📝' },
        });
        fireEvent.click(screen.getByRole('button', { name: 'Kaydet' }));
        expect(save).toHaveBeenCalledWith('Kişisel not — 📝');
    });
});
