#!/usr/bin/env node
// Read only copies of this app's WebKit database. Never prints note contents.
import { readdirSync } from 'node:fs';
import { resolve, relative, join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';

const protectedKeys = ['kuran-app-data', 'quran-app-language'];
function snapshot(root) {
    const walk = dir => readdirSync(dir, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? walk(join(dir, entry.name)) : entry.name === 'localstorage.sqlite3' ? [join(dir, entry.name)] : []);
    const entries = [];
    for (const file of walk(root)) for (const key of protectedKeys) {
        const hex = execFileSync('sqlite3', ['-readonly', file, `SELECT hex(value) FROM ItemTable WHERE key='${key}';`], { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trim();
        if (hex) entries.push({ database: relative(root, file), key, sha256: createHash('sha256').update(Buffer.from(hex, 'hex')).digest('hex') });
    }
    return entries.sort((a, b) => `${a.database}:${a.key}`.localeCompare(`${b.database}:${b.key}`));
}
try {
    const [before, after] = process.argv.slice(2);
    assert(before && after, 'Two local WebKit backup folders required.');
    const previous = snapshot(resolve(before)), current = snapshot(resolve(after));
    assert(previous.some(entry => entry.key === 'kuran-app-data'), 'No personal app record in baseline.');
    assert.deepEqual(current, previous, 'Protected records differ.');
    console.log(JSON.stringify({ byteIdentical: true, protectedRecordCount: previous.length, keysChecked: protectedKeys, noteContentsPrinted: false }, null, 2));
} catch {
    console.error('Personal storage verification failed or baseline unavailable. No contents were printed; no files were changed.');
    process.exitCode = 1;
}
