// @vitest-environment node
import { describe, it, expect } from 'vitest';
import { createDiyanetClient, normalizeMonth } from '../../server/diyanet.mjs';
import { createPrayerServer } from '../../server/prayer-api.mjs';
const NOW=Date.parse('2026-12-09T08:00:00Z');
// Synthetic structural fixture, not an assertion about actual prayer times.
const rawDay={gregorianDateShortIso8601:'2026-12-09',fajr:'05:00',sunrise:'07:00',dhuhr:'12:00',asr:'15:00',maghrib:'18:00',isha:'20:00'};
const json=(data,status=200)=>new Response(JSON.stringify({success:true,data}),{status,headers:{'Content-Type':'application/json'}});
function upstream(overrides={}) {
  const calls=[];
  const fetchImpl=async(url,options)=>{
    const path=new URL(url).pathname;calls.push({path,options});
    if(overrides[path])return overrides[path](options);
    if(path==='/Auth/Login'||path.startsWith('/Auth/RefreshToken/'))return json({accessToken:'TEST_ACCESS',refreshToken:'TEST_REFRESH'});
    if(path==='/api/Place/Countries')return json([{id:90,name:'Türkiye'}]);
    if(path==='/api/Place/States/90')return json([{id:1,name:'TEST İl'}]);
    if(path==='/api/Place/Cities/1')return json([{id:10,name:'TEST İlçe'}]);
    if(path==='/api/PrayerTime/Monthly/10')return json([rawDay]);
    throw new Error('Unexpected request');
  };
  return {calls,fetchImpl};
}
describe('Diyanet server integration with mocked upstream only',()=>{
  it('requires server credentials without making a network call',async()=>{
    const u=upstream(),c=createDiyanetClient({fetchImpl:u.fetchImpl});await expect(c.states()).rejects.toMatchObject({code:'configuration-required'});expect(u.calls).toEqual([]);
  });
  it('deduplicates simultaneous calls, caches and never returns tokens to the client',async()=>{
    const u=upstream(),c=createDiyanetClient({email:'TEST_EMAIL',password:'TEST_PASSWORD',fetchImpl:u.fetchImpl,now:()=>NOW});
    const [a,b]=await Promise.all([c.month(1,10),c.month(1,10)]);expect(a).toEqual(b);await c.month(1,10);
    expect(u.calls.filter(c=>c.path==='/Auth/Login')).toHaveLength(1);expect(u.calls.filter(c=>c.path.includes('/Monthly/'))).toHaveLength(1);
    expect(JSON.parse(u.calls[0].options.body)).toEqual({email:'TEST_EMAIL',password:'TEST_PASSWORD'});
    expect(JSON.stringify(a)).not.toMatch(/TEST_ACCESS|TEST_REFRESH|TEST_PASSWORD|TEST_EMAIL/);
    expect(a.days[0].times).toHaveLength(6);
  });
  it('rejects arbitrary countries/cities before querying prayer data',async()=>{
    const u=upstream(),c=createDiyanetClient({email:'TEST',password:'TEST',fetchImpl:u.fetchImpl,now:()=>NOW});
    await expect(c.month(2,10)).rejects.toMatchObject({status:400});await expect(c.month(1,999)).rejects.toMatchObject({status:400});expect(u.calls.some(c=>c.path.includes('/Monthly/'))).toBe(false);
  });
  it('refreshes expiring tokens once, with rotation, and bounds 401 retries',async()=>{
    let now=NOW;const u=upstream(),c=createDiyanetClient({email:'TEST',password:'TEST',fetchImpl:u.fetchImpl,now:()=>now});await c.states();now+=8*86400000;await c.states();expect(u.calls.some(c=>c.path==='/Auth/RefreshToken/TEST_REFRESH')).toBe(true);
    const bad=upstream({'/api/Place/Countries':()=>new Response('',{status:401})});
    await expect(createDiyanetClient({email:'TEST',password:'TEST',fetchImpl:bad.fetchImpl}).states()).rejects.toMatchObject({code:'upstream-auth'});expect(bad.calls.filter(c=>c.path==='/api/Place/Countries')).toHaveLength(2);
  });
  it('does not cache quota, malformed, duplicate or partial prayer responses',async()=>{
    for(const change of [{fajr:''},{gregorianDateShortIso8601:'2026-02-30'},{asr:'04:00'}]) expect(()=>normalizeMonth([{...rawDay,...change}])).toThrow();
    expect(()=>normalizeMonth([rawDay,rawDay])).toThrow();
    const u=upstream({'/api/Place/Countries':()=>new Response('',{status:429})}),c=createDiyanetClient({email:'TEST',password:'TEST',fetchImpl:u.fetchImpl});
    await expect(c.states()).rejects.toMatchObject({code:'upstream-quota'});await expect(c.states()).rejects.toMatchObject({code:'upstream-quota'});expect(u.calls.filter(c=>c.path==='/api/Place/Countries')).toHaveLength(1);
  });
  it('restricts HTTP routes, CORS, credentials and error disclosure',async()=>{
    const client={states:async()=>{throw new Error('SECRET_PASSWORD');},cities:async()=>[],month:async()=>({})};
    const server=createPrayerServer({client,allowedOrigins:['https://allowed.example']});
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    try {
      const base='http://127.0.0.1:'+server.address().port;
      expect((await fetch(base+'/api/prayer/states',{headers:{Origin:'https://denied.example'}})).status).toBe(403);
      const response=await fetch(base+'/api/prayer/states',{headers:{Origin:'https://allowed.example'}});expect(response.status).toBe(500);expect(await response.text()).not.toContain('SECRET');expect(response.headers.get('access-control-allow-origin')).toBe('https://allowed.example');
      expect((await fetch(base+'/Auth/Login')).status).toBe(404);
      expect((await fetch(base+'/api/prayer/states',{method:'POST'})).status).toBe(405);
    } finally { await new Promise(resolve=>server.close(resolve)); }
  });
  it('separates proxy clients only with explicit loopback trust and a valid rewritten IP',async()=>{
    const server=createPrayerServer({client:{states:async()=>[]},trustProxy:true});await new Promise(r=>server.listen(0,'127.0.0.1',r));
    try {
      const url='http://127.0.0.1:'+server.address().port+'/api/prayer/states';
      expect((await fetch(url)).status).toBe(400);
      expect((await fetch(url,{headers:{'X-Real-IP':'not-an-ip'}})).status).toBe(400);
      for(let i=0;i<60;i++)expect((await fetch(url,{headers:{'X-Real-IP':'192.0.2.1'}})).status).toBe(200);
      expect((await fetch(url,{headers:{'X-Real-IP':'192.0.2.1'}})).status).toBe(429);
      expect((await fetch(url,{headers:{'X-Real-IP':'192.0.2.2'}})).status).toBe(200);
    } finally {await new Promise(r=>server.close(r));}
  });
});
