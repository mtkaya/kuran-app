#!/usr/bin/env node
// Converts local credentials to a private Gradle input; never prints values.
import { readFileSync, writeFileSync, statSync, realpathSync, existsSync } from 'node:fs';
import { resolve, dirname, relative, isAbsolute, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const outsideRepo = path => {
    const rel = relative(root, path);
    return rel === '..' || rel.startsWith(`..${sep}`) || isAbsolute(rel);
};
const escapeProperty = value => value.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replace(/\r/g, '\\r').replace(/\t/g, '\\t').replace(/([ :=#!])/g, '\\$1')
    .replace(/[\u007f-\uffff]/g, char => `\\u${char.charCodeAt(0).toString(16).padStart(4, '0')}`);

try {
    const [credentialsArg, outputArg] = process.argv.slice(2);
    if (!credentialsArg || !outputArg) throw new Error('Yerel kimlik dosyasi ve yeni ozel cikti yolu gerekli.');
    const credentials = realpathSync(credentialsArg);
    const output = resolve(outputArg), parent = realpathSync(dirname(output));
    if (!outsideRepo(credentials) || !outsideRepo(parent)) throw new Error('Imzalama girdisi ve ciktisi depo disinda kalmali.');
    if (existsSync(output)) throw new Error('Mevcut imzalama dosyasi korunuyor; yeni bir cikti yolu secin.');
    if ((statSync(parent).mode & 0o077) || (statSync(credentials).mode & 0o077)) throw new Error('Ozel dizin 700, kimlik dosyasi 600 izinlerinde olmali.');
    const secret = JSON.parse(readFileSync(credentials, 'utf8'));
    if (!['keystore', 'alias', 'storePassword', 'keyPassword'].every(k => typeof secret[k] === 'string' && secret[k].length > 0)) throw new Error('Yerel imzalama alanlari eksik.');
    const key = realpathSync(secret.keystore);
    if (!outsideRepo(key) || !statSync(key).isFile() || (statSync(key).mode & 0o077)) throw new Error('Keystore depo disinda ve ozel izinli bir dosya olmali.');
    const properties = { storeFile: key, keyAlias: secret.alias, storePassword: secret.storePassword, keyPassword: secret.keyPassword };
    writeFileSync(output, Object.entries(properties).map(([k, v]) => `${k}=${escapeProperty(v)}\n`).join(''), { mode: 0o600, flag: 'wx' });
    console.log('Ozel Gradle imzalama girdisi hazir. Degerler yazdirilmadi; eski dosyalar korunuyor.');
} catch {
    console.error('Imzalama girdisi hazirlanamadi. Yol, izinler ve yerel alanlari kontrol edin; hicbir dosya silinmedi.');
    process.exitCode = 1;
}
