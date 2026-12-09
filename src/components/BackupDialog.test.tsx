import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    act,
    cleanup,
    fireEvent,
    render,
    screen,
    waitFor,
} from '@testing-library/react';
import { BackupDialog } from './BackupDialog';
import { LanguageProvider } from '../context/LanguageContext';
import { createBackup, MAX_BACKUP_BYTES } from '../storage/backup';
import { clearAllData, getPersonalData, PRE_RESTORE_BACKUP_KEY } from '../storage/storage';
import { DEFAULT_STORAGE } from '../storage/types';
import { useNotesStore } from '../store/notesStore';
import { useReadingStore } from '../store/readingStore';
import { useBookmarkStore } from '../store/bookmarkStore';
import { useSettingsStore } from '../store/settingsStore';
const exportFile = vi.hoisted(() => vi.fn());
vi.mock('../services/backupFile', () => ({ exportBackupFile: exportFile }));
const note = {
    id: 'current',
    surahId: 1,
    ayahId: 1,
    ayahNumber: 1,
    surahName: 'Test',
    content: 'Keep me',
    createdAt: 1,
    updatedAt: 2,
};
const incoming = () => ({
    ...DEFAULT_STORAGE,
    settings: { ...DEFAULT_STORAGE.settings, theme: 'dark' as const },
    notes: [
        { ...note, id: 'incoming', content: '<script>never execute</script>' },
    ],
});
function choose(text: string, size?: number) {
    const file = new File([text], 'backup.json', { type: 'application/json' });
    Object.defineProperty(file, 'text', { value: async () => text });
    if (size) Object.defineProperty(file, 'size', { value: size });
    fireEvent.change(screen.getByLabelText('Yedek dosyası seç'), {
        target: { files: [file] },
    });
}
function mount() {
    return render(
        <LanguageProvider>
            <BackupDialog onClose={vi.fn()} />
        </LanguageProvider>,
    );
}
function editWhileStorageIsFull() {
    const original = localStorage.setItem.bind(localStorage);
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const write = vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
        if (key === 'kuran-app-data') throw new DOMException('full', 'QuotaExceededError');
        original(key, value);
    });
    act(() => useNotesStore.getState().updateNote(note.id, 'Unsaved personal edit'));
    write.mockRestore();
    expect(JSON.parse(localStorage.getItem('kuran-app-data')!).notes[0].content).toBe(note.content);
    return useNotesStore.getState().notes[0];
}
describe('backup preview and safe restore', () => {
    it('consumes native Back to close the dialog rather than exiting the app, then removes the listener', () => {
        const close = vi.fn();
        const view = render(
            <LanguageProvider>
                <BackupDialog onClose={close} />
            </LanguageProvider>,
        );
        expect(
            window.dispatchEvent(
                new Event('kuran-native-back', { cancelable: true }),
            ),
        ).toBe(false);
        expect(close).toHaveBeenCalledOnce();
        view.unmount();
        expect(
            window.dispatchEvent(
                new Event('kuran-native-back', { cancelable: true }),
            ),
        ).toBe(true);
    });
    beforeEach(() => {
        clearAllData();
        localStorage.clear();
        localStorage.setItem('quran-app-language', 'tr');
        localStorage.setItem(
            'kuran-app-data',
            JSON.stringify({ ...DEFAULT_STORAGE, notes: [note] }),
        );
        useNotesStore.getState().loadNotes();
        useReadingStore.getState().hydrate();
        useBookmarkStore.getState().hydrate();
        useSettingsStore.getState().hydrate();
        exportFile.mockResolvedValue(undefined);
    });
    afterEach(() => {
        cleanup();
        vi.restoreAllMocks();
        clearAllData();
        vi.clearAllMocks();
    });
    it('previews without writing; merges by default and refreshes all stores', async () => {
        mount();
        const before = localStorage.getItem('kuran-app-data');
        choose(createBackup(incoming(), 'en'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
        expect(
            screen.getByRole('radio', { name: /Verilerimle birleştir/ }),
        ).toBeChecked();
        fireEvent.click(
            screen.getByRole('button', { name: 'Yedeği geri yükle' }),
        );
        expect(getPersonalData().notes.map((n) => n.id)).toEqual([
            'current',
            'incoming',
        ]);
        expect(useNotesStore.getState().notes).toHaveLength(2);
        expect(useSettingsStore.getState().theme).toBe('system');
        expect(localStorage.getItem('quran-app-language')).toBe('tr');
        expect(
            JSON.parse(localStorage.getItem(PRE_RESTORE_BACKUP_KEY)!).notes,
        ).toEqual([note]);
        expect(screen.getByRole('status')).toHaveTextContent(
            'Yedeğin geri yüklendi',
        );
    });
    it('requires explicit confirmation for replacement and allows opt-in settings restoration', async () => {
        mount();
        choose(createBackup(incoming(), 'tr'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        fireEvent.click(
            screen.getByRole('radio', { name: /Verilerimi değiştir/ }),
        );
        expect(
            screen.getByRole('button', { name: 'Yedeği geri yükle' }),
        ).toBeDisabled();
        fireEvent.click(
            screen.getByRole('checkbox', {
                name: /mevcut verilerimi değiştireceğini/,
            }),
        );
        fireEvent.click(
            screen.getByRole('checkbox', { name: /Görünüm ve dil/ }),
        );
        fireEvent.click(
            screen.getByRole('button', { name: 'Yedeği geri yükle' }),
        );
        expect(getPersonalData().notes.map((n) => n.id)).toEqual(['incoming']);
        expect(useSettingsStore.getState().theme).toBe('dark');
    });
    it.each([
        ['bad json', undefined],
        ['{}', MAX_BACKUP_BYTES + 1],
    ])(
        'rejects invalid or oversized files without changing current notes',
        async (text, size) => {
            mount();
            choose(text as string, size as number | undefined);
            await screen.findByRole('alert');
            expect(getPersonalData().notes).toEqual([note]);
            expect(
                screen.queryByRole('button', { name: 'Yedeği geri yükle' }),
            ).toBeNull();
        },
    );
    it('reports quota failure without updating stores or losing the existing record', async () => {
        mount();
        choose(createBackup(incoming(), 'tr'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        vi.spyOn(localStorage, 'setItem').mockImplementation(() => {
            throw new Error('full');
        });
        fireEvent.click(
            screen.getByRole('button', { name: 'Yedeği geri yükle' }),
        );
        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(getPersonalData().notes).toEqual([note]);
        expect(useNotesStore.getState().notes).toEqual([note]);
    });
    it('exports only validated current personal data', async () => {
        mount();
        fireEvent.click(screen.getByRole('button', { name: 'Dosyaya kaydet' }));
        await waitFor(() => expect(exportFile).toHaveBeenCalledOnce());
        expect(JSON.parse(exportFile.mock.calls[0][0]).data.notes).toEqual([
            note,
        ]);
    });
    it('exports a live note edit even when its disk write failed', async () => {
        const edited = editWhileStorageIsFull();
        mount();
        fireEvent.click(screen.getByRole('button', { name: 'Dosyaya kaydet' }));
        await waitFor(() => expect(exportFile).toHaveBeenCalledOnce());
        expect(JSON.parse(exportFile.mock.calls[0][0]).data.notes).toEqual([edited]);
    });
    it('keeps the failed-write edit in default merge and in the recovery file', async () => {
        mount();
        choose(createBackup(DEFAULT_STORAGE, 'tr'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        const edited = editWhileStorageIsFull();
        fireEvent.click(screen.getByRole('button', { name: 'Yedeği geri yükle' }));
        expect(useNotesStore.getState().notes).toEqual([edited]);
        expect(JSON.parse(localStorage.getItem('kuran-app-data')!).notes).toEqual([edited]);
        fireEvent.click(screen.getByRole('button', { name: 'Önceki veriyi dosyaya kaydet' }));
        await waitFor(() => expect(exportFile).toHaveBeenCalledOnce());
        expect(JSON.parse(exportFile.mock.calls[0][0]).data.notes).toEqual([edited]);
    });
    it('preserves the live edit and old disk state if the restore write fails', async () => {
        const edited = editWhileStorageIsFull();
        mount();
        choose(createBackup(incoming(), 'tr'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        const original = localStorage.setItem.bind(localStorage);
        vi.spyOn(localStorage, 'setItem').mockImplementation((key, value) => {
            if (key === 'kuran-app-data') throw new DOMException('full', 'QuotaExceededError');
            original(key, value);
        });
        fireEvent.click(screen.getByRole('button', { name: 'Yedeği geri yükle' }));
        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(useNotesStore.getState().notes).toEqual([edited]);
        expect(getPersonalData().notes).toEqual([edited]);
        expect(JSON.parse(localStorage.getItem('kuran-app-data')!).notes).toEqual([note]);
        expect(JSON.parse(localStorage.getItem(PRE_RESTORE_BACKUP_KEY)!).notes).toEqual([edited]);
    });
    it('reports read failure instead of exporting a successful empty backup', async () => {
        mount();
        const original = localStorage.getItem.bind(localStorage);
        vi.spyOn(localStorage, 'getItem').mockImplementation(key => {
            if (key === 'kuran-app-data') throw new DOMException('denied', 'SecurityError');
            return original(key);
        });
        fireEvent.click(screen.getByRole('button', { name: 'Dosyaya kaydet' }));
        await screen.findByRole('alert');
        expect(exportFile).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(useNotesStore.getState().notes).toEqual([note]);
    });
    it.each(['merge', 'replace'])('aborts %s restore before any write when current storage cannot be read', async mode => {
        mount();
        choose(createBackup(incoming(), 'tr'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        if (mode === 'replace') {
            fireEvent.click(screen.getByRole('radio', { name: /Verilerimi değiştir/ }));
            fireEvent.click(screen.getByRole('checkbox', { name: /mevcut verilerimi değiştireceğini/ }));
        }
        const original = localStorage.getItem.bind(localStorage);
        const read = vi.spyOn(localStorage, 'getItem').mockImplementation(key => {
            if (key === 'kuran-app-data') throw new DOMException('denied', 'SecurityError');
            return original(key);
        });
        const write = vi.spyOn(localStorage, 'setItem');
        fireEvent.click(screen.getByRole('button', { name: 'Yedeği geri yükle' }));
        expect(screen.getByRole('alert')).toBeInTheDocument();
        expect(write).not.toHaveBeenCalled();
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(useNotesStore.getState().notes).toEqual([note]);
        read.mockRestore();
        expect(getPersonalData().notes).toEqual([note]);
    });
    it('keeps the latest file preview when an earlier file read finishes late', async () => {
        mount();
        const before = localStorage.getItem('kuran-app-data');
        let finish!: (text: string) => void;
        const first = new File(['pending'], 'first.json');
        Object.defineProperty(first, 'text', { value: () => new Promise<string>(resolve => { finish = resolve; }) });
        fireEvent.change(screen.getByLabelText('Yedek dosyası seç'), { target: { files: [first] } });
        choose(createBackup({ ...incoming(), notes: [] }, 'tr'));
        const preview = await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        expect(preview.querySelector('dd')).toHaveTextContent('0');
        await act(async () => finish(createBackup(incoming(), 'tr')));
        expect(preview.querySelector('dd')).toHaveTextContent('0');
        expect(localStorage.getItem('kuran-app-data')).toBe(before);
    });
    it('restores opted-in language and displays the success message in that language', async () => {
        mount();
        choose(createBackup(incoming(), 'en'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        fireEvent.click(screen.getByRole('checkbox', { name: /Görünüm ve dil/ }));
        fireEvent.click(screen.getByRole('button', { name: 'Yedeği geri yükle' }));
        expect(screen.getByRole('status')).toHaveTextContent('Your backup has been restored');
        expect(localStorage.getItem('quran-app-language')).toBe('en');
    });
    it('makes the previous personal data available as a validated recovery file', async () => {
        mount();
        choose(createBackup(incoming(), 'tr'));
        await screen.findByRole('region', { name: 'Yedek önizlemesi' });
        fireEvent.click(screen.getByRole('button', { name: 'Yedeği geri yükle' }));
        const current = localStorage.getItem('kuran-app-data');
        fireEvent.click(screen.getByRole('button', { name: 'Önceki veriyi dosyaya kaydet' }));
        await waitFor(() => expect(exportFile).toHaveBeenCalledOnce());
        const recovery = JSON.parse(exportFile.mock.calls[0][0]);
        expect(recovery.language).toBe('tr');
        expect(recovery.data.notes).toEqual([note]);
        expect(localStorage.getItem('kuran-app-data')).toBe(current);
    });
});
