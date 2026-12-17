// Release preparation must not delete earlier artifacts or upload by default.
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync, execFileSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const root = process.cwd();
const script = resolve(root, 'scripts/build-ios-archive.sh');

describe('safe store release preparation', () => {
    it('increments iOS version and build past the authenticated store records', () => {
        const evidence = JSON.parse(readFileSync('docs/store-release/appstore-submission-20261217.json', 'utf8'));
        const pbx = readFileSync('ios/App/App.xcodeproj/project.pbxproj', 'utf8');
        const versions = [...pbx.matchAll(/MARKETING_VERSION = ([^;]+);/g)].map(match => match[1]);
        const builds = [...pbx.matchAll(/CURRENT_PROJECT_VERSION = (\d+);/g)].map(match => Number(match[1]));
        expect(versions).toEqual([evidence.candidateVersion, evidence.candidateVersion]);
        expect(builds).toEqual([evidence.candidateBuild, evidence.candidateBuild]);
        expect(evidence.candidateBuild).toBeGreaterThan(evidence.highestObservedUploadedBuild);
        expect(evidence.candidateVersion).not.toBe(evidence.productionVersion);
        expect(evidence.bundleId).toBe('com.arfhause.kuran.multilang');
        expect(evidence.pr24MustRemainDraft).toBe(true);
    });

    it('exports locally without silently uploading the IPA', () => {
        const options = readFileSync('scripts/ios-export-options.plist', 'utf8');
        expect(options).toMatch(/<key>destination<\/key>\s*<string>export<\/string>/);
        expect(options).not.toMatch(/<key>destination<\/key>\s*<string>upload<\/string>/);
        expect(options).toMatch(/<key>manageAppVersionAndBuildNumber<\/key>\s*<false\/>/);
    });

    it('refuses an existing archive and preserves its contents before invoking Xcode', () => {
        const temp = mkdtempSync(join(tmpdir(), 'quran-release-guard-'));
        const archive = join(temp, 'prior release.xcarchive');
        mkdirSync(archive);
        const sentinel = join(archive, 'prior-build.txt');
        writeFileSync(sentinel, 'keep the previous archive');
        const result = spawnSync('bash', [script, archive], { cwd: root, encoding: 'utf8' });
        expect(result.status).toBe(1);
        expect(result.stdout).toContain('arsiv hedefi zaten var; korunuyor');
        expect(result.stdout).not.toContain('Web katmani derleniyor');
        expect(readFileSync(sentinel, 'utf8')).toBe('keep the previous archive');
    });

    it('rejects a non-archive target before building', () => {
        const temp = mkdtempSync(join(tmpdir(), 'quran-release-target-'));
        const result = spawnSync('bash', [script, join(temp, 'not-an-archive')], { cwd: root, encoding: 'utf8' });
        expect(result.status).toBe(1);
        expect(result.stdout).toContain('.xcarchive ile bitmeli');
        expect(result.stdout).not.toContain('Web katmani derleniyor');
    });

    it('does not delete archives or opt into provisioning updates by default', () => {
        const source = readFileSync(script, 'utf8');
        expect(source).not.toMatch(/\brm\s+-[a-z]*r[a-z]*f/);
        expect(source).toContain('${ALLOW_PROVISIONING_UPDATES:-0}');
        expect(source).toContain('codesign --verify --deep --strict');
        expect(spawnSync('bash', ['-n', script]).status).toBe(0);
    });

    it('keeps local signing material and browser session artifacts out of Git', () => {
        const paths = ['AuthKey_example.p8', 'profile.mobileprovision', 'archive.xcarchive/Info.plist',
            'release.ipa', 'release.aab', '.playwright-cli/session.yml', 'output/local-report.json',
            'android/keystore.properties', 'android/.kotlin/cache'];
        const ignored = execFileSync('git', ['check-ignore', '--no-index', ...paths], { cwd: root, encoding: 'utf8' }).trim().split('\n');
        expect(ignored).toEqual(paths);
    });

    it('prepares bounded phone/tablet release notes in all nine application languages', () => {
        const metadata = JSON.parse(readFileSync('docs/store-release/whats-new.json', 'utf8'));
        expect(metadata.scope).toBe('phone-and-tablet-only');
        expect(metadata.nativeSpeakerReview).toBe(false);
        expect(metadata.storeSubmissionApproved).toBe(false);
        expect(Object.keys(metadata.locales).sort()).toEqual(['ar', 'bn', 'de', 'en', 'fr', 'id', 'tr', 'ur', 'zh']);
        for (const text of Object.values(metadata.locales) as string[]) {
            expect(text.trim().length).toBeGreaterThan(30);
            expect(text.length).toBeLessThanOrEqual(500);
        }
    });

    it('uses the verified next Play code and keeps unresolved store gates explicit', () => {
        const evidence = JSON.parse(readFileSync('docs/store-release/store-evidence.json', 'utf8'));
        const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
        const lock = JSON.parse(readFileSync('package-lock.json', 'utf8'));
        const gradle = readFileSync('android/app/build.gradle', 'utf8');
        const code = Number(gradle.match(/versionCode\s+(\d+)/)?.[1]);
        const name = gradle.match(/versionName\s+"([^"]+)"/)?.[1];
        expect(code).toBe(evidence.googlePlay.candidateVersionCode);
        expect(code).toBeGreaterThan(evidence.googlePlay.highestUploadedVersionCode);
        expect(name).toBe(pkg.version);
        expect(lock.version).toBe(pkg.version);
        expect(lock.packages[''].version).toBe(pkg.version);
        expect(evidence.readyToSubmit).toBe(false);
        expect(evidence.appStore.preflightIsUploadCandidate).toBe(false);
        expect(evidence.huaweiIncluded).toBe(false);
        expect(evidence.pr24MustRemainDraft).toBe(true);
    });
});
