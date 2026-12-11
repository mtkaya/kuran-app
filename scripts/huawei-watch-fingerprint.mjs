import { X509Certificate } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
export function watchFingerprint(publicKey) {
  const key=publicKey.export({format:'jwk'});
  if(key.kty!=='EC'||key.crv!=='P-256'||!key.x||!key.y) throw new Error('Huawei Lite Wearable requires the registered P-256 public key; unsupported certificate.');
  const x=Buffer.from(key.x,'base64url'),y=Buffer.from(key.y,'base64url');
  if(x.length!==32||y.length!==32) throw new Error('Invalid public key');
  const result='com.arfhause.quran.prayerwatch_'+Buffer.concat([Buffer.from([4]),x,y]).toString('base64');
  if(result.length>127) throw new Error('Lite Wearable fingerprint exceeds 127 characters');
  return result;
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href) {
  if(!process.argv[2]) throw new Error('Pass the PUBLIC watch signing certificate (.cer), never a private key.');
  console.log(watchFingerprint(new X509Certificate(await readFile(process.argv[2])).publicKey));
}
