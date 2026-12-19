#!/usr/bin/env node
// Real app captures only. Never generates or edits Quran or translation text.
import {createRequire} from 'node:module';
import {readFileSync, writeFileSync, mkdirSync, existsSync, copyFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';

const require=createRequire(import.meta.url);
const {chromium}=require(process.env.PLAYWRIGHT_MODULE || 'playwright');
const root=process.cwd(), base=process.env.PREVIEW_URL || 'http://127.0.0.1:4192';
if(!['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname)) throw new Error('Local preview required');
const out=resolve(root,process.env.OUT_DIR || 'design/store-assets/release-reader-complete-20261217');
const resume=process.env.RESUME_ASSETS==='1';
if(existsSync(out)&&!resume) throw new Error('Refusing to overwrite existing artwork');
if(resume&&!existsSync(resolve(out,'manifest.json'))) throw new Error('Cannot resume without a manifest');
if(!process.env.RAW_DIR) throw new Error('Set a private RAW_DIR for source captures');
const raw=resolve(process.env.RAW_DIR);
mkdirSync(out,{recursive:true}); mkdirSync(raw,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const image=file=>'data:image/png;base64,'+readFileSync(file).toString('base64');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brand=JSON.parse(readFileSync('src/i18n/brand.json','utf8'));
const ar=JSON.parse(readFileSync('src/data/ar.json','utf8')).data.surahs;
const quranFiles=['ar','tr','en','de','fr','zh','id','ur','bn','translit-en','translit-tr'];
const before=Object.fromEntries(quranFiles.map(l=>[l,sha(readFileSync(`src/data/${l}.json`))]));
const previous=JSON.parse(readFileSync('design/store-assets/release-reader-20261211/manifest.json','utf8'));
if(previous.webBuildIndexSha256!==sha(readFileSync('dist/index.html'))) throw new Error('Reader artwork and current UI differ');
const timestamp=Date.UTC(2026,11,17,6,0);
const ref=(surahId,ayahNumber)=>({surahId,ayahNumber,ayahId:ar[surahId-1].ayahs[ayahNumber-1].number,surahName:ar[surahId-1].englishName,timestamp});
const settings={theme:'dark',arabicFontSize:28,mealFontSize:18,showTransliteration:false,showTajweed:false,
    memorizationMode:false,readingMode:'digital',arabicFont:'Amiri Quran',mushafEdition:'diyanet',hasSeenTutorial:true};
const fixture={version:3,settings,notes:[],bookmarks:[[2,45],[2,46],[1,1],[36,1],[55,1],[67,1],[112,1],[114,1]].map(([s,a])=>ref(s,a)),
    lastRead:{...ref(2,45),readingMode:'digital',page:ar[1].ayahs[44].page},
    readingMarker:{...ref(2,46),readingMode:'digital',page:ar[1].ayahs[45].page}};
const manifest=resume?JSON.parse(readFileSync(resolve(out,'manifest.json'),'utf8')):{createdOn:'2026-12-17',kind:'browser-captured-store-artwork',sourceCommit:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),
    webBuildIndexSha256:sha(readFileSync('dist/index.html')),nativeDeviceCertification:false,translationNativeSpeakerReview:false,
    religiousText:'Unchanged repository pixels and data; no generated Quran or translation text.',syntheticPersonalRecords:true,
    sourceDataSha256:before,locales:Object.keys(brand),views:['reader','center','bookmarks','backup'],artifacts:[]};
if(manifest.webBuildIndexSha256!==sha(readFileSync('dist/index.html'))||JSON.stringify(manifest.sourceDataSha256)!==JSON.stringify(before)) throw new Error('Cannot mix artwork from different source data or UI');
const browser=await chromium.launch({channel:'chrome'});
async function compose(language,format,view,file,title,subtitle) {
    const tablet=format==='ipad', rtl=['ar','ur'].includes(language);
    const width=tablet?1366:393,height=tablet?1024:852,scale=tablet?2:3;
    const context=await browser.newContext({viewport:{width,height},deviceScaleFactor:scale});
    const page=await context.newPage();
    await page.setContent(`<!doctype html><html lang="${language}" dir="${rtl?'rtl':'ltr'}"><meta charset="utf-8"><style>
    *{box-sizing:border-box}html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;background:#102238;color:#eaf2fa;font-family:Arial,sans-serif}
    main{position:relative;width:100%;height:100%;padding:${tablet?'70px':'32px'}}
    .brand{direction:ltr;display:flex;align-items:center;gap:12px;color:#b9d2e8;font-size:${tablet?'17px':'10px'};letter-spacing:1px}.brand img{width:${tablet?'48px':'32px'};height:auto;mix-blend-mode:lighten}
    h1{font-size:${tablet?'44px':rtl?'29px':'32px'};line-height:1.25;font-weight:400;margin:${tablet?'145px':'22px'} 0 0;max-width:${tablet?'330px':'329px'};overflow-wrap:break-word}
    p{color:#b7c9db;font-size:${tablet?'20px':'13px'};line-height:1.5;max-width:${tablet?'325px':'329px'};margin:16px 0 0}
    .device{direction:ltr;position:absolute;background:#080f19;border:6px solid #52647b;border-radius:30px;padding:3px;overflow:hidden;${tablet?'width:860px;right:40px;top:210px':'width:264px;left:50%;top:246px;transform:translateX(-50%)'}}
    .device img{display:block;width:100%;height:auto;border-radius:20px}html[dir=rtl] .device{${tablet?'right:auto;left:40px':''}}
    </style><main><div class="brand"><img src="${image('assets/brand/web-logo.png')}" alt=""><span>THE HOLY QURAN: INDEXED</span></div><h1 data-copy>${esc(title)}</h1><p data-copy>${esc(subtitle)}</p><div class="device"><img src="${image(file)}" alt="App screenshot"></div></main></html>`);
    await page.evaluate(()=>document.fonts.ready);
    await page.waitForFunction(()=>[...document.images].every(i=>i.complete&&i.naturalWidth>0));
    const fits=await page.locator('[data-copy]').evaluateAll(nodes=>nodes.every(n=>{const b=n.getBoundingClientRect();return b.left>=0&&b.right<=innerWidth&&n.scrollWidth<=n.clientWidth+1&&(innerWidth>1000||b.bottom<240);}));
    if(!fits) throw new Error(`Marketing copy overflow ${language}/${format}/${view}`);
    const target=`${language}/${format}-${view}.png`;
    if(existsSync(resolve(out,target))) throw new Error('Preserve partial artwork before resuming: '+target);
    await page.screenshot({path:resolve(out,target),timeout:90000});
    const bytes=readFileSync(resolve(out,target));
    if(bytes[25]!==2) throw new Error('Opaque RGB PNG required');
    manifest.artifacts.push({file:target,language,format,view,sha256:sha(bytes),pixelSize:[bytes.readUInt32BE(16),bytes.readUInt32BE(20)],sourceScreenshotSha256:sha(readFileSync(file)),title,subtitle});
    await context.close();
}
async function capture(language,tablet) {
    const context=await browser.newContext({viewport:tablet?{width:1366,height:1024}:{width:393,height:852},deviceScaleFactor:tablet?2:3,isMobile:!tablet,hasTouch:true,locale:language,colorScheme:'dark',serviceWorkers:'block'});
    await context.route('**/*',route=>new URL(route.request().url()).origin===new URL(base).origin?route.continue():route.abort());
    await context.addInitScript(({language,fixture})=>{localStorage.setItem('quran-app-language',language);localStorage.setItem('kuran-app-data',JSON.stringify(fixture));sessionStorage.setItem('pwa-banner-dismissed','true');},{language,fixture});
    const page=await context.newPage(), errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(base,{waitUntil:'networkidle'});
    await page.locator('.reading-masthead').waitFor(); await page.evaluate(()=>document.fonts.ready);
    const format=tablet?'ipad':'iphone';
    const title=await page.locator('.reading-intro h1').innerText();
    const subtitle=await page.locator('.reading-intro > p').last().innerText();
    const backupSubtitle=await page.locator('button.reading-shortcut small').innerText();
    const file=view=>resolve(raw,`${language}-${format}-${view}.png`);
    const screen=async view=>{if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))throw new Error('UI horizontal overflow');if(errors.length)throw new Error(errors.join(';'));await page.screenshot({path:file(view),timeout:90000});};
    await screen('center'); await compose(language,format,'center',file('center'),title,subtitle);
    await page.locator('#saved-verses button.reading-secondary').click();
    await page.locator('#saved-verses').scrollIntoViewIfNeeded();
    const savedTitle=(await page.locator('#saved-title').innerText()).replace(/\s*8\s*$/,'').trim();
    await screen('bookmarks'); await compose(language,format,'bookmarks',file('bookmarks'),savedTitle,subtitle);
    await page.locator('button.reading-shortcut').click();
    await page.getByRole('dialog').waitFor(); await page.evaluate(()=>document.fonts.ready);
    const backupTitle=await page.locator('#backup-title').innerText();
    await screen('backup'); await compose(language,format,'backup',file('backup'),backupTitle,backupSubtitle);
    await context.close();
}
try {
    for(const language of Object.keys(brand)) {
        if(manifest.artifacts.filter(a=>a.language===language).length===8) continue;
        if(manifest.artifacts.some(a=>a.language===language)) throw new Error('Refusing an incomplete recorded locale');
        mkdirSync(resolve(out,language),{recursive:true});
        for(const format of ['iphone','ipad']) {
            const file=`${language}/${format}-reader.png`;
            const from=resolve(root,`design/store-assets/release-reader-20261211/${language}/${format}.png`);
            if(existsSync(resolve(out,file))) {
                if(sha(readFileSync(resolve(out,file)))!==sha(readFileSync(from))) throw new Error('Existing reader artwork differs');
            } else copyFileSync(from,resolve(out,file));
            const b=readFileSync(from);
            manifest.artifacts.push({file,language,format,view:'reader',sha256:sha(b),pixelSize:[b.readUInt32BE(16),b.readUInt32BE(20)],reusedVerifiedReader:true});
        }
        await capture(language,false); await capture(language,true);
        writeFileSync(resolve(out,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
        console.log(`OK ${language}: 4 iPhone + 4 iPad artwork files`);
    }
    for(const [language,hash] of Object.entries(before)) if(sha(readFileSync(`src/data/${language}.json`))!==hash)throw new Error('Religious source changed');
    console.log(`Prepared ${manifest.artifacts.length} assets. Source data unchanged. No uploads performed.`);
} finally {await browser.close();}
