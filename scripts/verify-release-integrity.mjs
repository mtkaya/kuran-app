#!/usr/bin/env node
// Structural/byte checks only; never edits or judges religious source text.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ref = process.argv[2] || 'origin/main';
const git = args => execFileSync('git',args,{cwd:root,maxBuffer:128*1024*1024});
const dataPaths = git(['ls-tree','-r','--name-only',ref,'--','src/data','public/data']).toString().trim().split('\n').filter(Boolean);
assert(dataPaths.length > 0);
const files = [...dataPaths,'public/fonts/amiri-quran.woff2'].map(path => {
    const actual = readFileSync(resolve(root,path));
    assert(actual.equals(git(['show',`${ref}:${path}`])),`Protected source changed: ${path}`);
    return {path,sha256:createHash('sha256').update(actual).digest('hex'),unchanged:true};
});
const arabic = JSON.parse(readFileSync(resolve(root,'src/data/ar.json'),'utf8')).data.surahs;
assert.equal(arabic.length,114);
assert.equal(arabic.reduce((sum,s)=>sum+s.ayahs.length,0),6236);
const ids = new Set();
for (const [index,surah] of arabic.entries()) {
    assert.equal(surah.number,index+1);
    for (const [i,ayah] of surah.ayahs.entries()) {
        assert.equal(ayah.numberInSurah,i+1);
        assert.equal(typeof ayah.text,'string'); assert(ayah.text.trim().length>0);
        assert(!ayah.text.includes('\ufffd')); assert(!ids.has(ayah.number)); ids.add(ayah.number);
    }
}
const report = {baseCommit:git(['rev-parse',ref]).toString().trim(),
    structuralChecks:{surahs:114,ayahs:6236,duplicateIds:0,emptyArabicRecords:0,replacementCharacters:0},
    contentAccuracyClaim:false,files};
mkdirSync(resolve(root,'docs/release-reader'),{recursive:true});
writeFileSync(resolve(root,'docs/release-reader/source-integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(`${dataPaths.length} data files and original Amiri font byte-identical; 114 surahs / 6236 ayahs structurally checked.`);
