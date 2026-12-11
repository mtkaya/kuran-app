import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

describe('shipped brand assets', () => {
    it('ships every manifest icon from Vite public/ with the matching MIME', () => {
        const manifest = JSON.parse(readFileSync('public/manifest.json','utf8'));
        expect(manifest.theme_color).toBe('#0a1728');
        expect(manifest.background_color).toBe('#0a1728');
        for(const icon of manifest.icons) {
            expect(icon.src.startsWith('./icons/')).toBe(true);
            expect(existsSync(resolve('public',icon.src))).toBe(true);
            expect(icon.type).toBe('image/webp');
        }
    });

    it('keeps all Apple touch/favicons available at the dimensions named by HTML', () => {
        const html = readFileSync('index.html','utf8');
        for(const [,size] of html.matchAll(/href="\/icons\/ios\/(\d+)\.png"/g)) {
            const png = readFileSync(`public/icons/ios/${size}.png`);
            expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([Number(size),Number(size)]);
        }
    });

    it('has an embedded, offline logo instead of an external image or font dependency', () => {
        const svg = readFileSync('public/logo.svg','utf8');
        const png = svg.match(/href="data:image\/png;base64,([^"]+)"/)![1];
        expect(Buffer.from(png,'base64')).toEqual(readFileSync('assets/brand/web-logo.png'));
        expect(svg).not.toContain('http://cdn');
        expect(svg).not.toContain('<text');
    });

    it('ships every referenced iOS splash image and a full-square opaque app icon', () => {
        const directory = 'ios/App/App/Assets.xcassets/Splash.imageset';
        const catalog = JSON.parse(readFileSync(`${directory}/Contents.json`,'utf8'));
        for(const image of catalog.images) expect(existsSync(`${directory}/${image.filename}`)).toBe(true);
        const icon = readFileSync('ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png');
        expect([icon.readUInt32BE(16),icon.readUInt32BE(20)]).toEqual([1024,1024]);
        expect(icon[25]).toBe(2); // PNG RGB, not RGBA/alpha.
        const electron = readFileSync('public/icons/icon-512x512.png');
        expect([electron.readUInt32BE(16),electron.readUInt32BE(20)]).toEqual([512,512]);
    });
});
