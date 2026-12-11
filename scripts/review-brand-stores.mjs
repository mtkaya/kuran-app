#!/usr/bin/env node
// A contact sheet for human language/layout review; never rewrites the exports.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const out = resolve(process.env.OUT_DIR || resolve(root,'design/store-assets/modern-emblem'));
const manifest = JSON.parse(readFileSync(resolve(out,'manifest.json'),'utf8'));
const tiles = Object.keys(manifest.locales).map(code => {
    const image = readFileSync(resolve(out,code,'iphone.png')).toString('base64');
    return `<section><div>${code.toUpperCase()}</div><img alt="${code}" src="data:image/png;base64,${image}"></section>`;
}).join('');
const browser = await chromium.launch({channel:'chrome'});
try {
    const page = await browser.newPage({viewport:{width:1080,height:1060},deviceScaleFactor:1});
    await page.setContent(`<style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#081421;color:#eaf2fa;font:14px Arial}main{display:grid;grid-template-columns:repeat(3,1fr);gap:18px}section{background:#102238}section>div{padding:12px 16px;color:#b9d2e8;letter-spacing:2px}img{display:block;width:100%;height:280px;object-fit:cover;object-position:top}</style><main>${tiles}</main>`);
    await page.waitForFunction(()=>[...document.images].every(image=>image.complete&&image.naturalWidth>0));
    await page.screenshot({path:resolve(out,'locale-overview.png'),fullPage:true});
} finally { await browser.close(); }
