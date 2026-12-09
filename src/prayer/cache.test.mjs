// @vitest-environment node
import { describe,it,expect } from 'vitest';
import { mkdtemp,readFile,writeFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openPrayerCache } from '../../server/cache.mjs';
import { createDiyanetClient } from '../../server/diyanet.mjs';
const now=Date.parse('2026-12-09T08:00:00Z');
describe('server durable cache',()=>{
  it('atomically retains public data and quota counters across restarts without credentials',async()=>{
    const dir=await mkdtemp(join(tmpdir(),'quran-prayer-cache-'));const path=join(dir,'cache.json');
    try {
      const disk=await openPrayerCache(path,()=>now);
      const snapshot={v:1,entries:[['/api/Place/Countries',{value:[{id:90,name:'Türkiye'}],expires:now+86400000}],['/api/Place/States/90',{value:[{id:1,name:'TEST'}],expires:now+86400000}]],budgets:[['/api/Place/Countries',{count:1,until:now+86400000}]]};
      await disk.save(snapshot);const restart=await openPrayerCache(path,()=>now);expect(restart.seed).toEqual(snapshot);
      const noNetwork=()=>{throw new Error('Network must not be used');};
      const client=createDiyanetClient({initialCache:restart.seed,persistCache:restart.save,fetchImpl:noNetwork,now:()=>now});expect(await client.states()).toEqual([{id:1,name:'TEST'}]);
      expect(await readFile(path,'utf8')).not.toMatch(/password|accessToken|refreshToken|email/);
    } finally {await rm(dir,{recursive:true,force:true});}
  });
  it('does not reset or overwrite corrupt cache/quota state',async()=>{
    const dir=await mkdtemp(join(tmpdir(),'quran-prayer-cache-'));const path=join(dir,'cache.json');
    try {await writeFile(path,'corrupt');await expect(openPrayerCache(path)).rejects.toThrow('cannot be verified');expect(await readFile(path,'utf8')).toBe('corrupt');}
    finally{await rm(dir,{recursive:true,force:true});}
  });
});
