import { Capacitor } from '@capacitor/core';
import { MAX_BACKUP_BYTES, BackupError } from '../storage/backup';

export async function exportBackupFile(text: string): Promise<void> {
    const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
    if (blob.size > MAX_BACKUP_BYTES) throw new BackupError('tooLarge');
    const filename = `kuran-yedek-${new Date().toISOString().replace(/[:.]/g, '-')}.json`;
    if (Capacitor.isNativePlatform()) {
        const [{ Filesystem, Directory, Encoding }, { Share }] =
            await Promise.all([
                import('@capacitor/filesystem'),
                import('@capacitor/share'),
            ]);
        const folder = 'reading-backups';
        const previous = await Filesystem.readdir({
            path: folder,
            directory: Directory.Cache,
        }).catch(() => ({ files: [] }));
        await Promise.all(
            previous.files
                .filter(
                    (file) =>
                        file.type === 'file' &&
                        file.mtime < Date.now() - 86_400_000,
                )
                .map((file) =>
                    Filesystem.deleteFile({
                        path: `${folder}/${file.name}`,
                        directory: Directory.Cache,
                    }).catch(() => {}),
                ),
        );
        const file = await Filesystem.writeFile({
            path: `${folder}/${filename}`,
            data: text,
            directory: Directory.Cache,
            encoding: Encoding.UTF8,
            recursive: true,
        });
        // Keep the file available to the receiving application. Some share
        // targets read it after the native sheet has already resolved.
        await Share.share({
            files: [file.uri],
            title: filename,
            dialogTitle: filename,
        });
        return;
    }
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
