#!/usr/bin/env node
// Read-only package integrity check. Does not sign, upload, or alter app data.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const option = name => {
    const i = args.indexOf(name);
    if (i < 0) return null;
    assert(args[i + 1] && !args[i + 1].startsWith('--'), `Missing value for ${name}`);
    return resolve(args[i + 1]);
};
const ios = option('--ios-app');
const android = option('--android-aab');
assert(ios || android, 'Pass --ios-app and/or --android-aab; local artifacts only.');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
function files(folder, prefix = '') {
    return readdirSync(folder, { withFileTypes: true }).flatMap(entry => {
        const name = prefix + entry.name;
        assert(!entry.isSymbolicLink(), `Unexpected web asset symlink: ${name}`);
        return entry.isDirectory() ? files(join(folder, entry.name), `${name}/`) : [name];
    }).sort();
}
const dist = resolve(root, 'dist');
const paths = files(dist);
assert(paths.includes('index.html') && paths.some(p => p.startsWith('assets/')), 'Build the web app first.');
const packaged = {};
if (ios) {
    assert(statSync(ios).isDirectory(), 'iOS input must be an extracted .app directory.');
    const bundle = execFileSync('plutil', ['-extract', 'CFBundleIdentifier', 'raw', '-o', '-', join(ios, 'Info.plist')], { encoding: 'utf8' }).trim();
    assert.equal(bundle, 'com.arfhause.kuran.multilang', 'Not the production iOS application identifier.');
    for (const path of paths) assert.equal(hash(readFileSync(join(ios, 'public', path))), hash(readFileSync(join(dist, path))), `Stale iOS web asset: ${path}`);
    packaged.ios = { bundle, matchingWebFiles: paths.length };
}
if (android) {
    assert(statSync(android).isFile(), 'Android input must be an existing AAB.');
    const entries = new Set(execFileSync('unzip', ['-Z1', android], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trim().split('\n'));
    for (const path of paths) {
        const entry = `base/assets/public/${path}`;
        assert(entries.has(entry), `Missing Android web asset: ${path}`);
        const bytes = execFileSync('unzip', ['-p', android, entry], { maxBuffer: 32 * 1024 * 1024 });
        assert.equal(hash(bytes), hash(readFileSync(join(dist, path))), `Stale Android web asset: ${path}`);
    }
    packaged.android = { matchingWebFiles: paths.length, nativeLibraries: [...entries].filter(p => p.endsWith('.so')).length };
}
console.log(JSON.stringify({ webIndexSha256: hash(readFileSync(join(dist, 'index.html'))), packaged,
    contentIntegrityVerified: true, storeSubmissionApproval: false,
    note: 'Asset equality does not certify signatures, store build numbers, real-device tests or store review.' }, null, 2));
