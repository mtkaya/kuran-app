import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { usePrayerCenter } from './usePrayerCenter';
import { emptyPrayerRecord, PRAYER_STORAGE_KEY } from './storage';
import { TEST_NOW, testAck, testMonth } from './testFixtures';
import type { HuaweiTransport } from './huawei';
const response = (value: unknown) => new Response(JSON.stringify(value), {status:200});
function deferred<T>() { let resolve!: (value: T) => void; let reject!: (value: unknown) => void; const promise = new Promise<T>((a,b)=>{resolve=a;reject=b;});return {promise,resolve,reject}; }
const fakeTransport = (): HuaweiTransport => ({availability:vi.fn().mockResolvedValue({available:true}),devices:vi.fn().mockResolvedValue({devices:[{id:'watch-1',name:'TEST GT'}]}),sync:vi.fn(),cancelSync:vi.fn().mockResolvedValue(undefined)});
function mockApi(month: (cityId: number) => Promise<Response> = async id=>response(testMonth(id))) {
    vi.stubGlobal('fetch',vi.fn(async (input: string | URL | Request) => {
        const url=new URL(String(input));
        if(url.pathname.endsWith('/states'))return response([{id:1,name:'TEST İl'}]);
        if(url.pathname.endsWith('/cities'))return response([{id:10,name:'TEST A'},{id:11,name:'TEST B'}]);
        return month(Number(url.searchParams.get('cityId')));
    }));
}
function mount(transport=fakeTransport()) { return renderHook(()=>usePrayerCenter('https://test.example/api/prayer',transport)); }
describe('prayer center async and persistence regressions',()=>{
    beforeEach(()=>{
        vi.useFakeTimers({toFake:['Date']});vi.setSystemTime(TEST_NOW);
        vi.spyOn(document,'visibilityState','get').mockReturnValue('visible');localStorage.clear();
        localStorage.setItem(PRAYER_STORAGE_KEY,JSON.stringify({...emptyPrayerRecord(),preferences:{stateId:1,cityId:10,automatic:false}}));
    });
    afterEach(()=>{cleanup();vi.restoreAllMocks();vi.unstubAllGlobals();vi.useRealTimers();});
    it('does not let a slow previous-city response overwrite the latest selection',async()=>{
        const a=deferred<Response>(),b=deferred<Response>();mockApi(id=>id===10?a.promise:b.promise);
        const {result}=mount();
        await waitFor(()=>expect(result.current.loading).toBe(true));
        act(()=>result.current.updatePreferences({cityId:11}));
        await act(async()=>{b.resolve(response(testMonth(11)));});await waitFor(()=>expect(result.current.schedule?.city.id).toBe(11));
        await act(async()=>{a.resolve(response(testMonth(10)));});expect(result.current.schedule?.city.id).toBe(11);
    });
    it('requires a stored acknowledgement; late confirmations cannot confirm a new city',async()=>{
        mockApi();const t=fakeTransport(),ack=deferred<{ack:unknown}>();vi.mocked(t.sync).mockReturnValue(ack.promise);
        const {result}=mount(t);await waitFor(()=>expect(result.current.schedule).not.toBeNull());
        await act(async()=>{await result.current.connect();});
        act(()=>{void result.current.transfer();});await waitFor(()=>expect(t.sync).toHaveBeenCalledTimes(1));expect(result.current.syncState).toBe('sending');
        const old=result.current.schedule!;act(()=>result.current.updatePreferences({cityId:null}));
        await act(async()=>{ack.resolve({ack:testAck(old)});});expect(result.current.syncState).toBe('idle');expect(result.current.schedule).toBeNull();
    });
    it('keeps an uncertain transfer visible and permits an idempotent manual retry',async()=>{
        mockApi();const t=fakeTransport();vi.mocked(t.sync).mockRejectedValueOnce(new Error('timeout'));
        const {result}=mount(t);await waitFor(()=>expect(result.current.schedule).not.toBeNull());await act(async()=>{await result.current.connect();});
        await act(async()=>{await result.current.transfer();});expect(result.current.syncState).toBe('error');
        const packet=result.current.schedule!;vi.mocked(t.sync).mockResolvedValue({ack:testAck(packet)});
        await act(async()=>{await result.current.transfer();});expect(result.current.syncState).toBe('confirmed');expect(result.current.lastConfirmation).toBe(TEST_NOW);
    });
    it('retries failed local persistence without claiming success or changing Quran records',async()=>{
        mockApi();const {result}=mount();await waitFor(()=>expect(result.current.schedule).not.toBeNull());
        localStorage.setItem('quran-notes','KEEP');const write=vi.spyOn(localStorage,'setItem').mockImplementation(()=>{throw new Error('full');});
        act(()=>result.current.updatePreferences({automatic:true}));expect(result.current.saveWarning).toBe(true);
        write.mockRestore();act(()=>result.current.retrySave());expect(result.current.saveWarning).toBe(false);expect(localStorage.getItem('quran-notes')).toBe('KEEP');
    });
    it('does not continuously retry a failed automatic transfer on timer ticks',async()=>{
        mockApi();const t=fakeTransport();vi.mocked(t.sync).mockRejectedValue(new Error('offline'));
        const {result}=mount(t);await waitFor(()=>expect(result.current.schedule).not.toBeNull());act(()=>result.current.updatePreferences({automatic:true}));
        await act(async()=>{await result.current.connect();});await waitFor(()=>expect(result.current.syncState).toBe('error'));
        expect(t.sync).toHaveBeenCalledTimes(1);
        await act(async()=>{await Promise.resolve();});expect(t.sync).toHaveBeenCalledTimes(1);
    });
});
