import { readFile, mkdir, writeFile, rename, stat } from 'node:fs/promises';
import { dirname } from 'node:path';
import { isSchedule } from '../wearables/huawei/entry/src/main/js/default/common/protocol.js';
import { places } from './diyanet.mjs';
const allowed = path => typeof path === 'string' && /^\/api\/(?:Place\/(?:Countries|States\/\d{1,10}|Cities\/\d{1,10})|PrayerTime\/Monthly\/\d{1,10})$/.test(path);
export async function openPrayerCache(path, now = Date.now) {
  let seed = {v:1, entries:[], budgets:[]};
  try {
    if ((await stat(path)).size > 5000000) throw new Error('Cache exceeds limit');
    seed = JSON.parse(await readFile(path,'utf8'));
    if (seed?.v !== 1 || !Array.isArray(seed.entries) || seed.entries.length > 512 || !Array.isArray(seed.budgets) || seed.budgets.length > 4096) throw new Error('Invalid cache');
    for (const entry of seed.entries) {
      if (!Array.isArray(entry) || entry.length !== 2 || !allowed(entry[0]) || !Number.isFinite(entry[1]?.expires) || entry[1].expires > now()+26*86400000) throw new Error('Invalid cache');
      const value=entry[1].value;
      if (entry[0].startsWith('/api/PrayerTime/')) {
        if (!Array.isArray(value?.days) || !value.days.length || value.days.length>40 || !Number.isInteger(value.fetchedAt) || value.fetchedAt>now()+300000) throw new Error('Invalid cache');
        for(const day of value.days) if(!isSchedule({v:1,kind:'schedule',id:'cache-check-00001',rev:value.fetchedAt,source:'diyanet',zone:'Europe/Istanbul',city:{id:1,name:'cache'},days:[day]})) throw new Error('Invalid cache');
      } else places(value);
    }
    for (const entry of seed.budgets) if(!Array.isArray(entry) || !allowed(entry[0]) || !Number.isInteger(entry[1]?.count) || entry[1].count<0 || entry[1].count>8 || !Number.isFinite(entry[1].until) || entry[1].until>now()+31*86400000) throw new Error('Invalid cache');
    seed.entries=seed.entries.filter(([,value])=>value.expires>now()); seed.budgets=seed.budgets.filter(([,value])=>value.until>now());
  } catch(error) { if(error.code!=='ENOENT') throw new Error('Prayer cache cannot be verified. Preserve it and repair before restarting.'); }
  let queue=Promise.resolve();
  return {seed, save(snapshot) {
    const json=JSON.stringify(snapshot);
    queue=queue.catch(()=>{}).then(async()=>{
      await mkdir(dirname(path),{recursive:true});
      await writeFile(path+'.next',json,{mode:0o600}); await rename(path+'.next',path);
    });
    return queue;
  }};
}
