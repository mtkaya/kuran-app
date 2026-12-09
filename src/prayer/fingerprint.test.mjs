// @vitest-environment node
import { describe,it,expect } from 'vitest';
import { generateKeyPairSync } from 'node:crypto';
import { watchFingerprint } from '../../scripts/huawei-watch-fingerprint.mjs';
describe('Huawei Lite Wearable peer identity',()=>{
  it('uses bundle + base64 raw public point, not an Android SHA-256 digest',()=>{
    const {publicKey}=generateKeyPairSync('ec',{namedCurve:'prime256v1'}),value=watchFingerprint(publicKey);
    expect(value).toMatch(/^com\.arfhause\.quran\.prayerwatch_[A-Za-z0-9+/]+=*$/);expect(value.length).toBeLessThanOrEqual(127);
    const bytes=Buffer.from(value.split('_')[1],'base64');expect(bytes.length).toBe(65);expect(bytes[0]).toBe(4);expect(value).not.toMatch(/^[a-f0-9]{64}$/i);
  });
  it('rejects certificates for incompatible key types',()=>{
    const {publicKey}=generateKeyPairSync('ec',{namedCurve:'secp384r1'});expect(()=>watchFingerprint(publicKey)).toThrow('P-256');
  });
});
