import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

// Official Huawei SDK download and published digest. Vendor code is never committed.
const sdkUrl = 'https://appfile1.hicloud.com/FileServer/getFile/app/011/111/111/0000000000011111111.20220209161346.43522763262440395126943714914431%3A20471231000000%3A0001%3A8EDF4876685B8F87BCACBB9324B8D8323327254529AC2EC0D784E297D66CA9CD.zip?needInitFileName=true';
const sha256 = '64130a347647f00d734662523b5a26daca015e87ece7d5d916f19753759a1b56';
const sdkOnly = process.argv.includes('--sdk-only');
const fingerprint = (process.env.HUAWEI_PHONE_SHA256 || '').replaceAll(':','').toUpperCase();
if (!sdkOnly && !/^[A-F0-9]{64}$/.test(fingerprint)) throw new Error('Set the public HUAWEI_PHONE_SHA256 signing fingerprint first. Never use private signing keys.');
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const output = join(root, 'wearables/huawei/entry/src/main/js/default/common');
const temporary = await mkdtemp(join(tmpdir(), 'quran-wearengine-'));
try {
  let bytes;
  if (process.env.HUAWEI_LITE_SDK_ZIP) bytes = await readFile(resolve(process.env.HUAWEI_LITE_SDK_ZIP));
  else {
    const response = await fetch(sdkUrl, {signal:AbortSignal.timeout(45000)});
    if (!response.ok) throw new Error('Official SDK download failed');
    bytes = Buffer.from(await response.arrayBuffer());
  }
  if (bytes.length === 0) throw new Error('Official SDK server returned an empty download. Obtain the exact SDK via Huawei Developers; checksum verification will not be bypassed.');
  if (createHash('sha256').update(bytes).digest('hex') !== sha256) throw new Error('Official SDK checksum mismatch');
  const zip = join(temporary, 'sdk.zip'); await writeFile(zip, bytes);
  const paths = execFileSync('unzip', ['-Z1', zip], {encoding:'utf8'}).split('\n').filter(p=>/(^|\/)wearengine\.js$/.test(p));
  if (paths.length !== 1) throw new Error('Unexpected SDK archive structure');
  const code = execFileSync('unzip', ['-p', zip, paths[0]]);
  await mkdir(output, {recursive:true}); await writeFile(join(output, 'wearengine.js'), code);
  if (!sdkOnly) {
    await writeFile(join(output,'peer.js'), `export const PHONE_PACKAGE = 'com.arfhause.holyquran.indexed';\nexport const PHONE_SHA256 = '${fingerprint}';\n`);
    const config = JSON.parse(await readFile(join(root,'wearables/huawei/entry/src/main/config.template.json'),'utf8'));
    config.module.metaData.customizeData[0].value = 'com.arfhause.holyquran.indexed:' + fingerprint;
    await writeFile(join(root,'wearables/huawei/entry/src/main/config.json'), JSON.stringify(config,null,2) + '\n');
  }
  console.log(sdkOnly ? 'Huawei Lite Wearable SDK checksum verified; signing configuration not generated.' : 'Huawei watch SDK and public peer configuration prepared. Open the source in a DevEco API 10 Lite Wearable project.');
} finally { await rm(temporary, {recursive:true, force:true}); }
