import { Capacitor, registerPlugin } from '@capacitor/core';
import { isSchedule, isStoredAck, scheduleView, type PrayerSchedule } from './protocol';
import { PrayerError } from './client';

export interface HuaweiDevice { id: string; name: string }
export interface HuaweiAvailability { available: boolean; reason?: string }
export interface HuaweiTransport {
    availability(): Promise<HuaweiAvailability>;
    devices(): Promise<{devices: HuaweiDevice[]}>;
    sync(options: {deviceId: string; payload: string}): Promise<{ack: unknown}>;
    cancelSync(): Promise<void>;
}
const native = registerPlugin<HuaweiTransport>('HuaweiPrayer');
export const huaweiTransport: HuaweiTransport = {
    async availability() {
        if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== 'android') return {available:false, reason:'android-required'};
        try { return await native.availability(); } catch { return {available:false, reason:'configuration-required'}; }
    },
    devices: () => native.devices(),
    sync: options => native.sync(options),
    async cancelSync() { if (Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'android') await native.cancelSync(); },
};

export async function syncToHuawei(transport: HuaweiTransport, deviceId: string, packet: PrayerSchedule, now = Date.now()): Promise<void> {
    if (!deviceId || deviceId.length > 256 || !isSchedule(packet) || scheduleView(packet, now).status !== 'ready') throw new PrayerError('stale');
    const result = await transport.sync({deviceId, payload:JSON.stringify(packet)});
    if (!isStoredAck(result.ack, packet)) throw new PrayerError('ack-invalid');
}
