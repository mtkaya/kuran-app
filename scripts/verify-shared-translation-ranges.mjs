// Read-only source verification. Never rewrites a corpus or the reviewed manifest.
// Network is intentionally opt-in; ordinary regression tests remain offline.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const readJSON = async relative => JSON.parse(await readFile(new URL(relative, import.meta.url), 'utf8'));
const manifest = await readJSON('../src/data/sharedTranslationRanges.json');
const corpus = await readJSON('../src/data/tr.json');
const rows = corpus.data.surahs.flatMap(surah => surah.ayahs.map(ayah => ({
    surah: surah.number, number: ayah.numberInSurah, global: ayah.number, text: ayah.text,
})));
const sha = text => createHash('sha256').update(text).digest('hex');
const decode = html => html.replace(/&quot;/g, '"').replace(/&#0?39;|&apos;/g, "'")
    .replace(/&amp;/g, '&').replace(/&nbsp;|&#160;/g, ' ')
    .replace(/&#(\d+);/g, (_, number) => String.fromCodePoint(Number(number)));
const strip = html => decode(html.replace(/<[^>]*>/g, ''));
const downloaded = new Map(await Promise.all(manifest.sources.map(async source => {
    const response = await fetch(source.url, { signal: AbortSignal.timeout(30000) });
    assert.equal(response.status, 200, source.url);
    const text = await response.text();
    if (sha(text) !== source.sha256) console.warn(`Source snapshot changed; checking range evidence: ${source.url}`);
    return [source.id, text];
})));

const sourceRows = new Map(downloaded.get('tanzil-corpus').split(/\r?\n/).flatMap(line => {
    const match = line.match(/^(\d+)\|(\d+)\|(.*)$/u);
    return match ? [[`${match[1]}:${match[2]}`, match[3]]] : [];
}));
assert.equal(sourceRows.size, 6236);
assert.equal(rows.length, 6236);
for (const row of rows) assert.equal(row.text, sourceRows.get(`${row.surah}:${row.number}`), `Corpus mismatch: ${row.surah}:${row.number}`);

// Tanzil's v2 diff preserves the old publisher's explicit comma-separated
// range labels. Read the pre-change side, not the inserted replacement.
const labelled = new Map();
const byGlobal = new Map(rows.map(row => [row.global, row]));
for (const hunk of downloaded.get('tanzil-change-log').matchAll(
    /<div class="info">\s*-(\d+)(?:,\d+)?\s+\+\d+(?:,\d+)?\s*<\/div>([\s\S]*?)(?=<div class="info">|$)/gu
)) {
    let cursor = Number(hunk[1]);
    for (const div of hunk[2].matchAll(/<div class="text ltr">([\s\S]*?)<\/div>/gu)) {
        const before = strip(div[1].replace(/<span class="ins">[\s\S]*?<\/span>/gu, '')).trim();
        if (!before) continue;
        const row = byGlobal.get(cursor++);
        const match = before.match(/^(\d+(?:,\s*\d+)+)\.\s+([\s\S]*)$/u);
        if (!match || !row) continue;
        const numbers = match[1].split(',').map(Number);
        if (row.number !== numbers[0] || !numbers.every((number, index) => number === numbers[0] + index)) continue;
        labelled.set(`${row.surah}:${numbers[0]}:${numbers[numbers.length - 1]}`, match[2].trim());
    }
}

for (const range of manifest.ranges) {
    const members = rows.filter(row => row.surah === range.surah && row.number >= range.start && row.number <= range.end);
    assert.equal(members.length, range.end - range.start + 1);
    members.forEach(row => assert.equal(sha(row.text), range.textSha256));
    const text = members[0].text;
    if (range.sourceId === 'tanzil-change-log') {
        assert.equal(labelled.get(`${range.surah}:${range.start}:${range.end}`), text, `Missing publisher label: ${range.surah}:${range.start}–${range.end}`);
    } else {
        // The secondary source explicitly labels the old Diyanet edition;
        // never compare it with the newer Diyanet/Kur'an Yolu editions.
        const flat = strip(downloaded.get(range.sourceId)).replace(/\s+/gu, ' ');
        const start = flat.indexOf('Diyanet İşleri (Eski) Meali');
        const end = flat.indexOf('Diyanet İşleri (Yeni) Meali', start);
        assert.ok(start >= 0 && end > start, `Old-edition section missing: ${range.sourceId}`);
        const old = flat.slice(start, end);
        const label = Array.from({ length: members.length }, (_, index) => range.start + index).join(',') + '.';
        const at = old.indexOf(label);
        assert.ok(at >= 0, `Range label missing: ${range.sourceId}`);
        assert.ok(old.slice(at + label.length).trim().startsWith(text), `Source text mismatch: ${range.sourceId}`);
    }
}
console.log(`Verified ${manifest.ranges.length} explicitly labelled ranges; all 6236 bundled meals match tr.diyanet. No files written.`);
