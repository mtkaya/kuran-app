import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exportBackupFile } from './backupFile';
import { MAX_BACKUP_BYTES } from '../storage/backup';
const native = vi.hoisted(() => ({
    active: false,
    writeFile: vi.fn(),
    readdir: vi.fn(),
    deleteFile: vi.fn(),
    share: vi.fn(),
}));
vi.mock('@capacitor/core', () => ({
    Capacitor: { isNativePlatform: () => native.active },
}));
vi.mock('@capacitor/filesystem', () => ({
    Directory: { Cache: 'CACHE' },
    Encoding: { UTF8: 'utf8' },
    Filesystem: native,
}));
vi.mock('@capacitor/share', () => ({ Share: native }));
describe('backup file delivery', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        native.active = false;
        native.writeFile.mockResolvedValue({
            uri: 'file:///cache/backup.json',
        });
        native.readdir.mockResolvedValue({ files: [] });
        native.share.mockResolvedValue({});
        native.deleteFile.mockResolvedValue({});
    });
    afterEach(() => {
        vi.useRealTimers();
        vi.restoreAllMocks();
        vi.clearAllMocks();
        vi.unstubAllGlobals();
    });
    it('downloads a UTF-8 JSON blob in browsers and releases its URL later', async () => {
        const create = vi.fn().mockReturnValue('blob:backup'),
            revoke = vi.fn();
        vi.stubGlobal(
            'URL',
            Object.assign(URL, {
                createObjectURL: create,
                revokeObjectURL: revoke,
            }),
        );
        const click = vi
            .spyOn(HTMLAnchorElement.prototype, 'click')
            .mockImplementation(() => {});
        await exportBackupFile('{"note":"ş"}');
        expect(create.mock.calls[0][0].type).toBe(
            'application/json;charset=utf-8',
        );
        expect(click).toHaveBeenCalledOnce();
        expect(document.querySelector('a[download]')).toBeNull();
        expect(revoke).not.toHaveBeenCalled();
        vi.advanceTimersByTime(30_000);
        expect(revoke).toHaveBeenCalledWith('blob:backup');
    });
    it('shares the cached native file and leaves it available for the recipient', async () => {
        native.active = true;
        native.readdir.mockResolvedValue({
            files: [
                {
                    name: 'old.json',
                    type: 'file',
                    mtime: Date.now() - 90_000_000,
                },
                { name: 'recent.json', type: 'file', mtime: Date.now() },
            ],
        });
        await exportBackupFile('personal data');
        expect(native.writeFile).toHaveBeenCalledWith(
            expect.objectContaining({
                directory: 'CACHE',
                encoding: 'utf8',
                data: 'personal data',
                recursive: true,
            }),
        );
        expect(native.share).toHaveBeenCalledWith(
            expect.objectContaining({ files: ['file:///cache/backup.json'] }),
        );
        expect(native.deleteFile).toHaveBeenCalledTimes(1);
        expect(native.deleteFile).toHaveBeenCalledWith({
            path: 'reading-backups/old.json',
            directory: 'CACHE',
        });
    });
    it('propagates native delivery failures without claiming success', async () => {
        native.active = true;
        native.share.mockRejectedValueOnce(new Error('cancelled'));
        await expect(exportBackupFile('{}')).rejects.toThrow('cancelled');
    });
    it('rejects oversized files before delivery', async () => {
        await expect(
            exportBackupFile('x'.repeat(MAX_BACKUP_BYTES + 1)),
        ).rejects.toMatchObject({ code: 'tooLarge' });
        expect(native.writeFile).not.toHaveBeenCalled();
    });
});
