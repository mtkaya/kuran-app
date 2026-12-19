// Input is pixel geometry produced by verify-diyanet-ayah-markers.py.
// Output is metadata only, to stdout; no source text or personal state is written.
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const index = JSON.parse(readFileSync(new URL('../src/utils/diyanetPageIndex.json', import.meta.url)));
const proof = JSON.parse(readFileSync(new URL('../docs/store-release/diyanet-page-index-20261219.json', import.meta.url)));
const corpus = JSON.parse(readFileSync(new URL('../src/data/ar.json', import.meta.url)));
const addresses = corpus.data.surahs.flatMap(surah => surah.ayahs.map(ayah => [surah.number, ayah.numberInSurah]));
const input = readFileSync(process.argv[2], 'utf8').trim().split('\n').map(JSON.parse);
assert.equal(input.length, index.pages.length);
let cursor = 0;
const pages = input.map((page, i) => {
    const source = index.pages[i];
    assert.equal(page.page, source[0] + index.imageOffset);
    assert.equal(page.expected, source[5]);
    assert.equal(page.boxes.length, source[5], `Unverified count on image ${page.page}`);
    assert.deepEqual(addresses[cursor], [source[1], source[2]]);
    const markers = page.boxes.map(([x, y, width, height]) => {
        for (const number of [x, y, width, height]) assert(Number.isInteger(number));
        assert(x > 0 && y > 0 && width > 0 && height > 0 && x + width < 1123 && y + height < 1625);
        const [surah, ayah] = addresses[cursor++];
        return [surah, ayah, x, y, width, height];
    });
    assert.deepEqual(addresses[cursor - 1], [source[3], source[4]]);
    return { page: page.page, markers };
});
assert.equal(cursor, 6236);
console.log(JSON.stringify({ version: 1, edition: 'diyanet', anchor: 'printed-ayah-number-medallion',
    coordinateSpace: { width: 1123, height: 1625, origin: 'top-left' },
    verification: 'pixel-components-exact-page-count-rtl-order',
    numericIndexSha256: proof.numericIndexSha256, imageSetSha256: proof.imageSetSha256, pages }, null, 0));
