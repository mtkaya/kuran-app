// Artificial protocol fixtures only. These are NOT actual Diyanet prayer times.
import type { PrayerDay, PrayerSchedule } from './protocol';
export const TEST_NOW = Date.parse('2026-12-09T08:00:00Z');
export const TEST_CLOCKS = ['05:00','07:00','12:00','15:00','18:00','20:00'];
export function testDay(date = '2026-12-09'): PrayerDay {
    return {date, offset:180, times:TEST_CLOCKS.map(t=>Date.parse(`${date}T${t}:00+03:00`)/1000) as PrayerDay['times']};
}
export function testSchedule(overrides: Partial<PrayerSchedule> = {}): PrayerSchedule {
    return {v:1,kind:'schedule',id:'test-packet-000001',rev:TEST_NOW,source:'diyanet',zone:'Europe/Istanbul',city:{id:10,name:'TEST · İlçe'},days:[testDay(),testDay('2026-12-10')],...overrides};
}
export const testMonth = (cityId = 10) => ({source:'diyanet',zone:'Europe/Istanbul',city:{id:cityId,name:'TEST · İlçe'},days:[testDay(),testDay('2026-12-10')],fetchedAt:TEST_NOW});
export const testAck = (packet: PrayerSchedule) => ({v:1,kind:'ack',id:packet.id,rev:packet.rev,status:'stored'});
