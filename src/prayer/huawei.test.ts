import { describe, it, expect, vi } from 'vitest';
import { syncToHuawei, type HuaweiTransport } from './huawei';
import { TEST_NOW, testAck, testSchedule } from './testFixtures';
const transport = (ack:unknown):HuaweiTransport => ({availability:vi.fn(),devices:vi.fn(),cancelSync:vi.fn(),sync:vi.fn().mockResolvedValue({ack})});
describe('phone acknowledgement contract',()=>{
    it('resolves only after this watch confirms durable storage',async()=>{
        const p=testSchedule(),t=transport(testAck(p));await expect(syncToHuawei(t,'watch',p,TEST_NOW)).resolves.toBeUndefined();expect(t.sync).toHaveBeenCalledWith({deviceId:'watch',payload:JSON.stringify(p)});
    });
    it.each(['sent','storage-error','older','busy'])('never treats %s as a saved schedule',async status=>{
        const p=testSchedule();await expect(syncToHuawei(transport({...testAck(p),status}),'watch',p,TEST_NOW)).rejects.toThrow('ack-invalid');
    });
    it('rejects a timeout or expired packet without reporting success',async()=>{
        const p=testSchedule(),t=transport(null);vi.mocked(t.sync).mockRejectedValue(new Error('timeout'));
        await expect(syncToHuawei(t,'watch',p,TEST_NOW)).rejects.toThrow('timeout');
        vi.mocked(t.sync).mockClear();await expect(syncToHuawei(t,'watch',p,TEST_NOW+86400000*4)).rejects.toThrow('stale');expect(t.sync).not.toHaveBeenCalled();
    });
});
