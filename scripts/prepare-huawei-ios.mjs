import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Pinned to Huawei's published archive and SHA-256. Never silently use another SDK.
export const IOS_SDK_SHA256 = '5f3da9870877a8db970728a8a22b70f08d54d5b583fa01a933b1f576775732f1';
const url = 'https://contentcenter-vali-drcn.dbankcdn.cn/pvt_2/DeveloperAlliance_package_901_9/b7/v3/3iau8jCvTz67OWqOS1jaqw/iOS_WearEngineSDK_1.0.0.305.zip?HW-CC-Date=20260611T023200Z&HW-CC-Expire=315360000&HW-CC-KV=V1&HW-CC-Sign=1BF96640F0BF2A434BD14CFABE126F103FBBDE9197A0A15CDBD6FD364E31B269';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const temporary = await mkdtemp(join(tmpdir(), 'quran-huawei-ios-'));
try {
    let bytes;
    if (process.env.HUAWEI_IOS_SDK_ZIP) bytes = await readFile(resolve(process.env.HUAWEI_IOS_SDK_ZIP));
    else {
        const response = await fetch(url, { signal: AbortSignal.timeout(45000) });
        if (!response.ok) throw new Error('Official Huawei iOS SDK download failed');
        bytes = Buffer.from(await response.arrayBuffer());
    }
    if (createHash('sha256').update(bytes).digest('hex') !== IOS_SDK_SHA256) throw new Error('Official Huawei iOS SDK checksum mismatch');
    const archive = join(temporary, 'sdk.zip'); await writeFile(archive, bytes);
    execFileSync('unzip', ['-q', archive, '-d', temporary]);
    const vendor = join(root, 'ios/Vendor'); await mkdir(vendor, {recursive: true});
    await cp(join(temporary, 'WearEngineSDK.xcframework'), join(vendor, 'WearEngineSDK.xcframework'), {recursive: true});
    console.log('Huawei iOS SDK 1.0.0.305 verified and prepared. No authorization credentials or watch signing files were generated.');
} finally { await rm(temporary, {recursive: true, force: true}); }
