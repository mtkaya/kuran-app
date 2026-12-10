#!/usr/bin/env node
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ref = process.argv[2] || 'origin/main';
const git = args => execFileSync('git',args,{cwd:root,maxBuffer:128*1024*1024});
git(['diff','--exit-code',ref,'--','src/data','public/data','src/storage','src/store','capacitor.config.ts','ios/App/App.xcodeproj/project.pbxproj']);
const paths = git(['ls-tree','-r','--name-only',ref,'--','src/data','public/data']).toString().trim().split('\n').filter(Boolean);
const files = paths.map(path => {
    const expected = git(['show',`${ref}:${path}`]);
    const actual = readFileSync(resolve(root,path));
    if(!actual.equals(expected)) throw new Error(`Protected source changed: ${path}`);
    return {path,sha256:createHash('sha256').update(actual).digest('hex'),unchanged:true};
});
const report = {baseCommit:git(['rev-parse',ref]).toString().trim(),unchangedFiles:files.length,files};
mkdirSync(resolve(root,'docs/brand'),{recursive:true});
writeFileSync(resolve(root,'docs/brand/content-integrity.json'),JSON.stringify(report,null,2)+'\n');
console.log(`${files.length} source/data files byte-identical to ${ref}. Storage/stores and native bundle configuration unchanged.`);
