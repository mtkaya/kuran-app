import { describe, it, expect } from 'vitest';
import { isSchedule, scheduleView, clockTime, countdown, utf8Length, isStoredAck } from './protocol';
import { buildSchedule, prayerApiBase, parsePlaces } from './client';
import { TEST_NOW, testAck, testDay, testMonth, testSchedule } from './testFixtures';

describe('Diyanet phone/watch protocol (artificial fixtures, not live times)', () => {
    it('uses UTC instants and the selected location, not the viewer timezone', () => {
        const packet = testSchedule();
        expect(isSchedule(packet)).toBe(true);
        const view = scheduleView(packet, TEST_NOW);
        expect(view.status).toBe('ready'); expect(view.next?.index).toBe(2);
        expect(clockTime(view.day,2)).toBe('12:00'); expect(countdown(view.remaining)).toBe('01:00:00');
    });
    it('advances at the exact event and after the last time into tomorrow', () => {
        const packet = testSchedule();
        expect(scheduleView(packet, packet.days[0].times[2]*1000).next?.index).toBe(3);
        const after = scheduleView(packet, packet.days[0].times[5]*1000+1000);
        expect(after.next?.index).toBe(0); expect(after.next?.tomorrow).toBe(true);
    });
    it('hides times and countdown when today is missing, expired or corrupted', () => {
        for (const now of [Date.parse('2026-12-08T12:00:00Z'),Date.parse('2026-12-11T12:00:00Z')]) {
            const view = scheduleView(testSchedule(), now); expect(view.status).toBe('stale'); expect(view.day).toBeNull(); expect(view.remaining).toBeNull();
        }
        expect(scheduleView(null,TEST_NOW).status).toBe('missing');
        expect(scheduleView({...testSchedule(),source:'other'},TEST_NOW).day).toBeNull();
    });
    it.each([
        (p: ReturnType<typeof testSchedule>) => ({...p, v:2}),
        (p: ReturnType<typeof testSchedule>) => ({...p, zone:'UTC'}),
        (p: ReturnType<typeof testSchedule>) => ({...p, days:[{...p.days[0],offset:0}]}),
        (p: ReturnType<typeof testSchedule>) => ({...p, note:'never transfer reading data'}),
        (p: ReturnType<typeof testSchedule>) => ({...p, days:[p.days[0],p.days[0]]}),
        (p: ReturnType<typeof testSchedule>) => ({...p, days:[{...p.days[0],date:'2026-02-30'}]}),
        (p: ReturnType<typeof testSchedule>) => ({...p, days:[{...p.days[0],times:p.days[0].times.slice(1)}]}),
        (p: ReturnType<typeof testSchedule>) => ({...p, days:[{...p.days[0],times:[...p.days[0].times].reverse()}]}),
        (p: ReturnType<typeof testSchedule>) => ({...p, city:{...p.city,name:'\u0000bad'}}),
    ])('rejects malformed, duplicated or extended packets', change => expect(isSchedule(change(testSchedule()))).toBe(false));
    it('bounds seven complete days by actual UTF-8 bytes without splitting a day', () => {
        const days = Array.from({length:20},(_,i)=>testDay(new Date(Date.UTC(2026,11,9+i)).toISOString().slice(0,10)));
        const raw = {...testMonth(),city:{id:10,name:'Ş'.repeat(75)},days};
        const packet = buildSchedule(raw,10,TEST_NOW,'test-packet-000001');
        expect(packet.days.length).toBeGreaterThan(0); expect(packet.days.length).toBeLessThanOrEqual(7);
        expect(utf8Length(JSON.stringify(packet))).toBeLessThanOrEqual(1024);
        expect(utf8Length('aŞ🕌')).toBe(7); expect(isSchedule(packet)).toBe(true);
    });
    it('does not accept wrong-city or missing-current-day server responses', () => {
        expect(()=>buildSchedule(testMonth(11),10,TEST_NOW,'test-packet-000001')).toThrow('invalid-response');
        expect(()=>buildSchedule({...testMonth(),days:[testDay('2026-12-10')]},10,TEST_NOW,'test-packet-000001')).toThrow('stale');
    });
    it('accepts only exact stored acknowledgements for this revision and transaction', () => {
        const packet = testSchedule(), ack = testAck(packet);
        expect(isStoredAck(ack,packet)).toBe(true);
        for(const bad of [{...ack,id:'other'},{...ack,rev:ack.rev-1},{...ack,status:'sent'},{...ack,extra:true},null]) expect(isStoredAck(bad,packet)).toBe(false);
    });
    it('accepts HTTPS or local development only, without credentials in public configuration', () => {
        expect(prayerApiBase(undefined)).toBeNull();
        expect(prayerApiBase('https://api.example.com/api/prayer/')).toBe('https://api.example.com/api/prayer');
        expect(prayerApiBase('http://localhost:8787/api/prayer',true)).toContain('localhost');
        for(const url of ['http://api.example.com','https://user:secret@example.com','https://example.com/?token=secret']) expect(()=>prayerApiBase(url)).toThrow();
        expect(()=>parsePlaces([{id:1,name:'a'},{id:1,name:'b'}])).toThrow();
    });
});
