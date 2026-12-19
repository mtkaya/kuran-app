#!/usr/bin/env node
// Deterministic composition: Quran/translation pixels come ONLY from the live app.
// No account, signing key, private user storage, image generation or upload is used.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { resolve, dirname, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const base = process.env.PREVIEW_URL || 'http://127.0.0.1:4186';
if (!['localhost', '127.0.0.1', '[::1]'].includes(new URL(base).hostname)) throw new Error('Use a local production preview.');
const out = resolve(process.env.OUT_DIR || resolve(root, 'design/store-assets/modern-emblem'));
const mode = process.env.READER_MODE || 'normal';
if (!['normal', 'digital'].includes(mode)) throw new Error('READER_MODE must be normal or digital.');
if (existsSync(out)) throw new Error('Refusing to overwrite an existing store package; choose a new OUT_DIR.');
const raw = resolve(root, 'screenshots/brand-sources', String(Date.now()));
const copy = JSON.parse(readFileSync(resolve(root, 'src/i18n/brand.json'), 'utf8'));
const arabic = JSON.parse(readFileSync(resolve(root, 'src/data/ar.json'), 'utf8'));
const arabicSurah = arabic.data.surahs.find(s => s.number === 2);
const ayah = arabicSurah.ayahs.find(a => a.numberInSurah === 45);
const sha = data => createHash('sha256').update(data).digest('hex');
const esc = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const imageUri = file => `data:image/png;base64,${readFileSync(file).toString('base64')}`;
const mark = imageUri(resolve(root, 'assets/brand/web-logo.png'));
const settings = {
    theme:'dark', arabicFontSize:28, mealFontSize:18, showTransliteration:false,
    showTajweed:false, memorizationMode:false, readingMode:mode,
    arabicFont:'Amiri Quran', mushafEdition:'diyanet', hasSeenTutorial:true,
};
const position = {surahId:2, ayahId:ayah.number, ayahNumber:45, surahName:'Bakara', readingMode:mode, ...(mode === 'digital' ? {page:ayah.page} : {})};
const manifest = {
    baseCommit:execFileSync('git',['rev-parse','HEAD'],{cwd:root,encoding:'utf8'}).trim(),
    kind:'browser-captured-store-artwork',
    readingMode:mode,
    webBuildIndexSha256:sha(readFileSync(resolve(root,'dist/index.html'))),
    sourceWorkingTreeDirty:execFileSync('git',['status','--porcelain','--','src','public'],{cwd:root,encoding:'utf8'}).trim().length > 0,
    nativeDeviceCertification:false, translationNativeSpeakerReview:false,
    religiousText:'Unchanged repository data; no generated Quran/translation text.',
    sourceArabicSha256:sha(readFileSync(resolve(root,'src/data/ar.json'))),
    locales:{}, artifacts:[],
};
mkdirSync(out,{recursive:true}); mkdirSync(raw,{recursive:true});
const browser = await chromium.launch({channel:'chrome'});

async function capture(language, tablet) {
    const ctx = await browser.newContext({
        viewport:tablet ? {width:1366,height:1024} : {width:393,height:852},
        deviceScaleFactor:tablet ? 2 : 3,
        isMobile:!tablet, hasTouch:true, locale:language, colorScheme:'dark',
    });
    await ctx.addInitScript(({language,settings,position}) => {
        localStorage.setItem('quran-app-language',language);
        localStorage.setItem('kuran-app-data',JSON.stringify({version:3,settings,notes:[],bookmarks:[],lastRead:position,readingMarker:null}));
        sessionStorage.setItem('pwa-banner-dismissed','true');
    },{language,settings,position});
    const page = await ctx.newPage();
    const errors = [], failedResources = [];
    page.on('pageerror',error => errors.push(error.message));
    page.on('response',response => { if(response.status() >= 400) failedResources.push({url:response.url(),status:response.status()}); });
    await page.goto(base,{waitUntil:'networkidle'});
    await page.locator('.reading-masthead').waitFor();
    await page.locator('a[href^="/surah/2?ayah=45"]').first().click();
    await page.locator(mode === 'digital' ? '.digital-reader' : '.reader-scroll').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(mode => [...document.querySelectorAll(mode === 'digital' ? '.digital-end' : '.reader-ayah')].some(e => e.textContent.includes('45')), mode);
    // Initial resume scroll runs after layout; wait until the target passage is visible.
    if (mode === 'normal') {
        await page.locator('.reader-passage').filter({has:page.locator('button.reader-ayah-select', {hasText:'45'})}).first().waitFor();
    } else {
        // Select the real source verse; expose its existing translation on phones.
        await page.locator(`#digital-ayah-${ayah.number} .digital-verse-button`).click();
        await page.locator(`#digital-ayah-${ayah.number}`).scrollIntoViewIfNeeded();
    }
    await page.waitForTimeout(350);
    const expected = JSON.parse(readFileSync(resolve(root,`src/data/${language}.json`),'utf8')).data.surahs.find(s => s.number === 2).ayahs.find(a => a.numberInSurah === 45).text;
    const sourceArabic = ayah.text;
    const textCheck = await page.evaluate(({sourceArabic,expected}) => ({
        arabicUnchanged:[...document.querySelectorAll('.reader-arabic, .digital-arabic')].some(e => e.textContent === sourceArabic),
        translationUnchanged:[...document.querySelectorAll('.reader-meal, .digital-meal-text')].some(e => e.textContent === expected),
        overflow:document.documentElement.scrollWidth > innerWidth,
    }),{sourceArabic,expected});
    if(errors.length || !textCheck.arabicUnchanged || !textCheck.translationUnchanged || textCheck.overflow) {
        throw new Error(`Capture QA failed for ${language}/${tablet?'tablet':'phone'}: ${JSON.stringify({errors,textCheck})}`);
    }
    const file = resolve(raw,`${language}-${tablet?'tablet':'phone'}.png`);
    await page.screenshot({path:file});
    await ctx.close();
    return {file,sha256:sha(readFileSync(file)),textCheck,failedResources};
}

function poster(language, format, screen) {
    const rtl = ['ar','ur'].includes(language);
    const c = copy[language];
    const tablet = format === 'ipad';
    const feature = format === 'feature';
    const width = tablet ? 1366 : feature ? 1024 : format === 'play-phone' ? 360 : 393;
    const height = tablet ? 1024 : feature ? 500 : format === 'play-phone' ? 640 : 852;
    const scale = feature ? 1 : tablet ? 2 : 3;
    const font = ['ar','ur','bn','zh'].includes(language) ? 'Arial,sans-serif' : 'Georgia,serif';
    const headline = c.headline.map(esc).join('<br>');
    const subtitle = c.subtitle.map(esc).join('<br>');
    const brand = `<div class="brand" dir="ltr"><img src="${mark}" alt=""><span>THE HOLY QURAN: INDEXED</span></div>`;
    return { width,height,scale,html:`<!doctype html><html lang="${language}" dir="${rtl?'rtl':'ltr'}"><head><meta charset="utf-8"><style>
        *{box-sizing:border-box}html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:#0a1728;color:#eaf2fa;font-family:Arial,sans-serif}
        .art{position:relative;width:100%;height:100%;padding:${tablet?'76px':feature?'64px':'36px 32px'};background:#102238}
        .brand{display:flex;align-items:center;gap:${tablet?'16px':'10px'};font-size:${tablet?'17px':'11px'};letter-spacing:1px;color:#b9d2e8;line-height:1.5}
        .brand img{width:${tablet?'48px':'36px'};height:${tablet?'48px':'36px'};mix-blend-mode:lighten}
        h1{font-family:${font};font-size:${tablet?'68px':feature?'64px':rtl?'37px':'44px'};font-weight:400;line-height:${rtl?'1.5':'1.12'};letter-spacing:${rtl?'0':'-1.5px'};margin:${tablet?'60px':feature?'40px':'28px'} 0 0;overflow-wrap:break-word}
        p{font-size:${tablet?'23px':feature?'20px':'14px'};line-height:1.6;color:#b7c9db;margin:20px 0 0}
        .device{position:absolute;direction:ltr;border:${tablet?'8px':'5px'} solid #52647b;padding:${tablet?'5px':'3px'};background:#080f19;border-radius:${tablet?'30px':'32px'};overflow:hidden}
        .device img{display:block;width:100%;height:auto;border-radius:${tablet?'17px':'22px'}}
        .phone{width:${format==='play-phone'?'174px':'236px'};left:50%;top:${format==='play-phone'?'246px':'300px'};transform:translateX(-50%) rotate(-3deg)}
        .tablet{width:860px;right:56px;top:190px;transform:rotate(-2deg)}
        html[dir="rtl"] .tablet{left:56px;right:auto}
        .feature-mark{position:absolute;inset-inline-end:68px;top:90px;width:310px;height:310px;mix-blend-mode:lighten}
        .feature h1{max-width:580px}.feature .brand{font-size:15px}.feature p{max-width:560px}
        .ipad h1{margin-top:170px;font-size:48px;max-width:350px}.ipad p{max-width:350px;font-size:20px}
        .play-phone{padding:28px}.play-phone h1{font-size:${rtl?'32px':'36px'};margin-top:20px}.play-phone p{font-size:13px;margin-top:15px}
    </style></head><body><main class="art ${format}">${brand}<h1 data-check-text>${headline}</h1>${feature?'':`<p data-check-text>${subtitle}</p>`}${feature?`<img class="feature-mark" src="${mark}" alt="">`:`<div class="device ${tablet?'tablet':'phone'}"><img src="${screen}" alt="Existing app screenshot"></div>`}</main></body></html>` };
}

async function compose(language, format, source) {
    const spec = poster(language,format,source ? imageUri(source.file) : '');
    const ctx = await browser.newContext({viewport:{width:spec.width,height:spec.height},deviceScaleFactor:spec.scale});
    const page = await ctx.newPage();
    await page.setContent(spec.html);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0));
    const fits = await page.locator('[data-check-text]').evaluateAll(nodes => nodes.every(e => {
        const b = e.getBoundingClientRect();
        return e.scrollWidth <= e.clientWidth+1 && b.left >= 0 && b.right <= innerWidth;
    }));
    if(!fits) throw new Error(`Marketing text overflow: ${language}/${format}`);
    const file = `${language}/${format}.png`;
    await page.screenshot({path:resolve(out,file)});
    const png = readFileSync(resolve(out,file));
    const pixelSize = [png.readUInt32BE(16),png.readUInt32BE(20)];
    manifest.artifacts.push({file,pixelSize,sha256:sha(png),sourceScreenshotSha256:source?.sha256 || null});
    await ctx.close();
}

try {
    for(const language of Object.keys(copy)) {
        mkdirSync(resolve(out,language));
        const phone = await capture(language,false);
        const tablet = await capture(language,true);
        manifest.locales[language] = {
            direction:['ar','ur'].includes(language)?'rtl':'ltr',
            translationSourceSha256:sha(readFileSync(resolve(root,`src/data/${language}.json`))),
            phone:{...phone,file:relative(root,phone.file)},tablet:{...tablet,file:relative(root,tablet.file)},
        };
        await compose(language,'iphone',phone);
        await compose(language,'ipad',tablet);
        await compose(language,'play-phone',phone);
        await compose(language,'feature',null);
        writeFileSync(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
        console.log(`OK ${language}: 4 exports; source Arabic and translation DOM equal repository data.`);
    }
} finally { await browser.close(); }
console.log(`Prepared ${manifest.artifacts.length} store assets in ${out}. No uploads performed.`);
