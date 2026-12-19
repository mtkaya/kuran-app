#!/usr/bin/env node
// Local browser smoke checks. Uses synthetic personal records and unchanged repo text.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4192';
assert(['127.0.0.1', 'localhost', '[::1]'].includes(new URL(base).hostname), 'Local preview only');
assert(process.env.QA_OUT_DIR, 'Choose a private QA_OUT_DIR outside the repository');
const out = resolve(process.env.QA_OUT_DIR);
mkdirSync(out, {recursive:true});
const corpus = code => JSON.parse(readFileSync(`src/data/${code}.json`, 'utf8')).data.surahs[1].ayahs;
const ar = corpus('ar'), tr = corpus('tr');
const source = ar.slice(44,46).map(a => a.text);
const settings = {theme:'dark',arabicFontSize:28,mealFontSize:18,showTransliteration:false,showTajweed:false,
    memorizationMode:false,readingMode:'digital',arabicFont:'Amiri Quran',mushafEdition:'diyanet',hasSeenTutorial:true};
const report = {browser:'Chrome',nativeDeviceTest:false,cases:[]};
const browser = await chromium.launch({channel:'chrome'});
async function setup({mode='digital',theme='dark',width=393,height=852,language='tr',tutorial=true,workers='block',size=28}={}) {
    const context = await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:width<768,hasTouch:true,
        locale:language,colorScheme:theme,serviceWorkers:workers});
    await context.route('**/*',route => new URL(route.request().url()).origin === new URL(base).origin ? route.continue() : route.abort());
    await context.addInitScript(({settings,mode,theme,language,tutorial,size,id,page}) => {
        if (localStorage.getItem('kuran-app-data')) return;
        localStorage.setItem('quran-app-language',language);
        localStorage.setItem('kuran-app-data',JSON.stringify({version:3,settings:{...settings,theme,readingMode:mode,hasSeenTutorial:tutorial,arabicFontSize:size},
            notes:[],bookmarks:[],readingMarker:null,lastRead:{surahId:2,ayahId:id,ayahNumber:45,surahName:'Bakara',readingMode:mode,...(mode==='digital'?{page}:{})}}));
        sessionStorage.setItem('pwa-banner-dismissed','true');
    },{settings,mode,theme,language,tutorial,size,id:ar[44].number,page:ar[44].page});
    const page = await context.newPage();
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    return {context,page,errors};
}
async function enter(page,mode='digital') {
    await page.goto(base,{waitUntil:'networkidle'});
    await page.locator('.reading-masthead').waitFor();
    await page.locator('a[href^="/surah/2?ayah=45"]').first().click();
    await page.locator(mode==='digital'?'.digital-reader':'.reader-scroll').waitFor();
    await page.locator(mode==='digital'?'.digital-arabic':'.reader-arabic').first().waitFor();
    await page.evaluate(()=>document.fonts.ready);
}
try {
    for (const mode of ['normal','digital']) for (const theme of ['light','dark']) for (const [format,width,height] of [['mobile',393,852],['tablet',1180,820]]) {
        const {context,page,errors}=await setup({mode,theme,width,height});
        try {
            await enter(page,mode);
            if(mode==='digital') await page.locator('#digital-ayah-52 .digital-verse-button').click();
            const state=await page.evaluate(({mode,source,meal})=>{
                const arabic=[...document.querySelectorAll(mode==='digital'?'.digital-arabic':'.reader-arabic')];
                const meals=[...document.querySelectorAll(mode==='digital'?'.digital-meal-text':'.reader-meal')];
                return {sourceUnchanged:source.every(t=>arabic.some(e=>e.textContent===t)),
                    sharedMealCount:meals.filter(e=>e.textContent===meal).length,
                    fontLoaded:[...document.fonts].some(f=>f.family==='Scheherazade New'&&f.status==='loaded'),
                    font:getComputedStyle(arabic.find(e=>e.textContent===source[0])).fontFamily,
                    dark:document.documentElement.classList.contains('dark'),overflow:document.documentElement.scrollWidth>innerWidth,
                    legacyFont:JSON.parse(localStorage.getItem('kuran-app-data')).settings.arabicFont};
            },{mode,source,meal:tr[44].text});
            assert(state.sourceUnchanged&&state.fontLoaded&&!state.overflow,JSON.stringify(state));
            assert.equal(state.sharedMealCount,1); assert.equal(state.dark,theme==='dark');
            assert(state.font.startsWith('"Scheherazade New"')); assert.equal(state.legacyFont,'Amiri Quran');
            assert.deepEqual(errors,[]);
            await page.screenshot({path:resolve(out,`${mode}-${format}-${theme}.png`)});
            report.cases.push({mode,format,theme,...state});
            console.log(`PASS ${mode}/${format}/${theme}`);
        } finally {await context.close();}
    }
    for(const language of ['tr','en','de','fr','zh','ar','id','ur','bn']) {
        const {context,page,errors}=await setup({language,tutorial:false});
        try {
            await page.goto(base,{waitUntil:'networkidle'});
            const dialog=page.getByRole('dialog'); await dialog.waitFor();
            assert.equal(await page.locator('.app-welcome').getAttribute('dir'),['ar','ur'].includes(language)?'rtl':'ltr');
            assert.equal(await page.locator('.app-welcome .brand-mark').count(),1);
            for(let step=0;step<3;step++) {
                assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
                await page.screenshot({path:resolve(out,`intro-${language}-${step+1}.png`)});
                await page.locator('.app-welcome-action').click();
            }
            await dialog.waitFor({state:'detached'}); await page.reload({waitUntil:'networkidle'});
            await page.locator('.reading-masthead').waitFor();
            assert.equal(await dialog.count(),0);assert.deepEqual(errors,[]);
            report.cases.push({kind:'localized-first-run',language,replay:false});
            console.log(`PASS intro/${language}`);
        } finally {await context.close();}
    }
    const small=await setup({width:320,height:568,size:48});
    try {
        await enter(small.page); await small.page.locator('#digital-ayah-52 .digital-verse-button').click();
        assert.equal(await small.page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
        await small.page.setViewportSize({width:1180,height:820});
        await small.page.locator('.digital-translation-panel').waitFor();
        assert.equal(await small.page.locator('[data-translation-range="2:45–46"]').count(),1);
        await small.page.setViewportSize({width:820,height:1180});
        await small.page.locator('.digital-inline-meal').first().waitFor();
        assert.equal(await small.page.locator('[data-translation-range="2:45–46"]').count(),1);
        assert.deepEqual(small.errors,[]);
        report.cases.push({kind:'large-font-and-rotation',width:320,fontSize:48,sharedMealCount:1});
        console.log('PASS large-font/rotation');
    } finally {await small.context.close();}
    const offline=await setup({workers:'allow'});
    try {
        await enter(offline.page);
        await offline.page.evaluate(()=>navigator.serviceWorker.ready);
        await offline.page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
        await enter(offline.page); await offline.context.setOffline(true);
        const bytes=await offline.page.evaluate(async()=>{
            const result=[];
            for(const path of ['/fonts/amiri-quran.woff2','/fonts/scheherazade-new-4.500.woff2']) {
                const r=await fetch(path);result.push({status:r.status,bytes:(await r.arrayBuffer()).byteLength});
            } return result;
        });
        assert.deepEqual(bytes,[{status:200,bytes:45688},{status:200,bytes:124783}]);
        await enter(offline.page);
        assert.deepEqual(offline.errors,[]);
        report.cases.push({kind:'warm-cache-offline-relaunch',bytes});console.log('PASS offline/relaunch');
    } finally {await offline.context.close();}
    writeFileSync(resolve(out,'browser-verification.json'),JSON.stringify(report,null,2)+'\n');
    console.log(`PASS ${report.cases.length} scenarios`);
} finally {await browser.close();}
