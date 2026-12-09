import { describe, it, expect } from 'vitest';
import { createInbox } from '../../wearables/huawei/entry/src/main/js/default/common/inbox.js';
import { TEST_NOW, testSchedule, testAck } from './testFixtures';
function harness({initial='',failWrite=false,partial=false,defer=false} = {}) {
  let pending = null, writes = 0;
  const values={};
  const acks = [], changes=[];
  const storage = {get:options=>options.success(values[options.key]||''),set:options=>{writes++; if(failWrite) return options.fail(); const run=()=>{values[options.key]=partial?'partial':options.value;options.success();};if(defer)pending=run;else run();}};
  if(initial) {
    const seed=createInbox({get:o=>o.success(''),set:o=>{values[o.key]=o.value;o.success();}},()=>{},()=>{},()=>TEST_NOW);seed.load(()=>{});seed.receive(initial);writes=0;
  }
  const inbox = createInbox(storage,text=>acks.push(JSON.parse(text)),(packet,error)=>changes.push({packet,error}),()=>TEST_NOW);
  inbox.load(()=>{});
  return {inbox,acks,changes,storage,get writes(){return writes;},flush:()=>pending()};
}
describe('Huawei watch durable acknowledgement',()=>{
  it('acknowledges only after write and exact readback',()=>{
    const h=harness({defer:true}), p=testSchedule(); h.inbox.receive(JSON.stringify(p));
    expect(h.acks).toEqual([]);h.flush();expect(h.acks).toEqual([testAck(p)]);expect(h.changes.at(-1).packet).toEqual(p);
  });
  it.each([{failWrite:true},{partial:true}])('does not confirm a failed or partial write', options=>{
    const old=testSchedule({rev:TEST_NOW-1000,id:'test-packet-old001'}),h=harness({...options,initial:JSON.stringify(old)});
    h.inbox.receive(JSON.stringify(testSchedule()));expect(h.acks.at(-1).status).toBe('storage-error');expect(h.changes.at(-1).packet).toEqual(old);
    let restored;const restarted=createInbox(h.storage,()=>{},p=>{restored=p;},()=>TEST_NOW);restarted.load(()=>{});expect(restored).toEqual(old);
  });
  it('keeps duplicate retries idempotent and rejects older/conflicting schedules',()=>{
    const p=testSchedule(),h=harness({initial:JSON.stringify(p)});
    h.inbox.receive(JSON.stringify(p));expect(h.writes).toBe(0);expect(h.acks.at(-1).status).toBe('stored');
    h.inbox.receive(JSON.stringify({...p,rev:p.rev-1}));expect(h.acks.at(-1).status).toBe('older');
    h.inbox.receive(JSON.stringify({...p,id:'test-packet-other1'}));expect(h.acks.at(-1).status).toBe('conflict');expect(h.writes).toBe(0);
  });
  it('serializes writes and does not let late callbacks mutate a destroyed page',()=>{
    const h=harness({defer:true});h.inbox.receive(JSON.stringify(testSchedule()));
    h.inbox.receive(JSON.stringify(testSchedule({rev:TEST_NOW+1})));expect(h.acks.at(-1).status).toBe('busy');
    h.inbox.dispose();h.flush();expect(h.acks.some(a=>a.status==='stored')).toBe(false);
  });
  it('does not apply malformed, expired or oversize messages',()=>{
    const h=harness();h.inbox.receive('bad');h.inbox.receive('x'.repeat(1025));h.inbox.receive(JSON.stringify({...testSchedule(),source:'other'}));expect(h.writes).toBe(0);
  });
});
