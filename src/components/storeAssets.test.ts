import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { LANGUAGES } from '../context/LanguageContext';

const sha = (data: Buffer) => createHash('sha256').update(data).digest('hex');
const dimensions = {iphone:[1179,2556],ipad:[2732,2048],'play-phone':[1080,1920],feature:[1024,500]};

describe.each(['design/store-assets/modern-emblem', 'design/store-assets/release-reader-20261211'])('localized store package %s', root => {
    const manifest = JSON.parse(readFileSync(`${root}/manifest.json`,'utf8'));
    it('contains all nine locales and only the expected 36 full-size exports', () => {
        expect(Object.keys(manifest.locales).sort()).toEqual(LANGUAGES.map(l => l.code).sort());
        expect(manifest.artifacts).toHaveLength(36);
        expect(manifest.nativeDeviceCertification).toBe(false);
        expect(manifest.translationNativeSpeakerReview).toBe(false);
        if (root.endsWith('20261211')) expect(manifest.readingMode).toBe('digital');
    });

    it.each(LANGUAGES)('preserves source text and verifies all four $code PNGs', ({code}) => {
        const locale = manifest.locales[code];
        expect(locale.translationSourceSha256).toBe(sha(readFileSync(`src/data/${code}.json`)));
        expect(manifest.sourceArabicSha256).toBe(sha(readFileSync('src/data/ar.json')));
        for(const source of [locale.phone,locale.tablet]) {
            expect(source.file.startsWith('screenshots/brand-sources/')).toBe(true);
            expect(source.textCheck).toEqual({arabicUnchanged:true,translationUnchanged:true,overflow:false});
            expect(source.failedResources).toEqual([]);
        }
        for(const [name,size] of Object.entries(dimensions)) {
            const file = `${code}/${name}.png`;
            const artifact = manifest.artifacts.find((item: {file:string}) => item.file === file);
            expect(artifact).toBeDefined();
            const png = readFileSync(`${root}/${file}`);
            expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual(size);
            expect(png[25]).toBe(2); // Opaque RGB PNG, no alpha.
            expect(artifact.sha256).toBe(sha(png));
            expect(artifact.pixelSize).toEqual(size);
        }
    });
});
