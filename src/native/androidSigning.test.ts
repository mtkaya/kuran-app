import { mkdtempSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { spawnSync } from 'node:child_process';
import { describe, expect, it } from 'vitest';

const script = resolve('scripts/prepare-android-signing.mjs');
function fixture() {
    const dir = mkdtempSync(join(tmpdir(), 'quran-signing-test-'));
    const key = join(dir, 'test-only.jks'), credentials = join(dir, 'credentials.private.json'), output = join(dir, 'keystore.properties');
    writeFileSync(key, 'not a real signing key', { mode: 0o600 });
    const password = 'synthetic-only: ü\\=# value';
    writeFileSync(credentials, JSON.stringify({ keystore: key, alias: 'test', storePassword: password, keyPassword: password }), { mode: 0o600 });
    return { dir, key, credentials, output, password };
}
describe('private Android signing input', () => {
    it('creates a private escaped properties file outside Git without printing credentials', () => {
        const f = fixture(); const result = spawnSync(process.execPath, [script, f.credentials, f.output], { encoding: 'utf8' });
        expect(result.status).toBe(0);
        expect(statSync(f.output).mode & 0o777).toBe(0o600);
        expect(readFileSync(f.output, 'utf8')).toContain('\\u00fc');
        expect(readFileSync(f.output, 'utf8')).toContain('\\=');
        expect(result.stdout + result.stderr).not.toContain(f.password);
    });
    it('refuses to overwrite an existing private input and preserves the original key', () => {
        const f = fixture(); writeFileSync(f.output, 'keep this input');
        const before = readFileSync(f.key);
        const result = spawnSync(process.execPath, [script, f.credentials, f.output], { encoding: 'utf8' });
        expect(result.status).toBe(1);
        expect(readFileSync(f.output, 'utf8')).toBe('keep this input');
        expect(readFileSync(f.key)).toEqual(before);
        expect(result.stdout + result.stderr).not.toContain(f.password);
    });
    it('rejects an output in the repository', () => {
        const f = fixture();
        expect(spawnSync(process.execPath, [script, f.credentials, resolve('must-not-create.properties')]).status).toBe(1);
    });
    it('refuses to replace an existing AAB before invoking the build', () => {
        const f = fixture(), bundleDir = join(f.dir, 'outputs/bundle/release'); mkdirSync(bundleDir, { recursive: true });
        const bundle = join(bundleDir, 'app-release.aab'); writeFileSync(bundle, 'previous bundle');
        const result = spawnSync('bash', ['scripts/build-signed-bundle.sh'], { encoding: 'utf8', env: { ...process.env, QURAN_ANDROID_BUILD_DIR: f.dir } });
        expect(result.status).toBe(1);
        expect(result.stdout).toContain('onceki bundle korunuyor');
        expect(readFileSync(bundle, 'utf8')).toBe('previous bundle');
    });
});
