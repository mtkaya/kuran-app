#!/usr/bin/env node
// Mechanical exports of the user-approved emblem, not image/text generation.
import { readFileSync, writeFileSync, copyFileSync, readdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const logo = readFileSync(resolve(root, 'assets/brand/web-logo.png'));
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 448 448" role="img" aria-labelledby="title"><title id="title">The Holy Quran: Indexed</title><image width="448" height="448" href="data:image/png;base64,${logo.toString('base64')}"/></svg>\n`;
writeFileSync(resolve(root, 'public/logo.svg'), svg);

execFileSync(process.execPath, [
    'node_modules/@capacitor/assets/bin/capacitor-assets', 'generate',
    '--ios', '--android', '--pwa', '--assetPath', 'assets/brand',
    '--iconBackgroundColor', '#0a1728', '--iconBackgroundColorDark', '#0a1728',
    '--splashBackgroundColor', '#0a1728', '--splashBackgroundColorDark', '#0a1728',
    '--logoSplashTargetWidth', '420', '--pwaManifestPath', 'public/manifest.json',
], { cwd: root, stdio: 'inherit' });

const manifestPath = resolve(root, 'public/manifest.json');
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
manifest.theme_color = '#0a1728';
manifest.background_color = '#0a1728';
for (const icon of manifest.icons) {
    if (icon.src.endsWith('.webp')) {
        const filename = icon.src.split('/').at(-1);
        // The asset tool writes to repository-root icons/, which Vite does not copy.
        copyFileSync(resolve(root, 'icons', filename), resolve(root, 'public/icons', filename));
        icon.src = `./icons/${filename}`;
        icon.type = 'image/webp';
    }
}
writeFileSync(manifestPath, JSON.stringify(manifest, null, 2) + '\n');
// Electron's existing packaging paths require PNG, not the PWA WebP icon.
const nativeIcon = resolve(root, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
// These legacy links are still used by Apple touch icons and manifest shortcuts.
// sips is the macOS image exporter; it only resizes this approved source.
for (const filename of readdirSync(resolve(root, 'public/icons/ios'))) {
    if (!/^\d+\.png$/.test(filename)) continue;
    const size = filename.split('.')[0];
    execFileSync('sips', ['-z', size, size, nativeIcon, '--out', resolve(root, 'public/icons/ios', filename)], { stdio: 'pipe' });
}
for (const size of [48, 72, 96, 144, 192, 512]) {
    execFileSync('sips', ['-z', String(size), String(size), nativeIcon, '--out', resolve(root, `public/icons/android/android-launchericon-${size}-${size}.png`)], { stdio: 'pipe' });
}
execFileSync('sips', ['-z', '512', '512', nativeIcon, '--out', resolve(root, 'public/icons/icon-512x512.png')], { stdio: 'pipe' });
console.log('Approved emblem exported to web, PWA, Android, iOS and Electron assets.');
