import { beforeEach, describe, expect, it, vi } from 'vitest';
const mock = vi.hoisted(() => ({
    platform: 'ios', native: true,
    plugin: {availability: vi.fn(), devices: vi.fn(), sync: vi.fn(), cancelSync: vi.fn()},
}));
vi.mock('@capacitor/core', () => ({Capacitor: {isNativePlatform: () => mock.native, getPlatform: () => mock.platform}, registerPlugin: () => mock.plugin}));
import { huaweiTransport } from './huawei';

describe('native iPhone Huawei bridge gate', () => {
    beforeEach(() => { vi.clearAllMocks(); mock.native = true; mock.platform = 'ios'; });
    it('uses the native iOS availability result, not an unconditional success', async () => {
        mock.plugin.availability.mockResolvedValue({available: false, reason: 'configuration-required'});
        expect(await huaweiTransport.availability()).toEqual({available: false, reason: 'configuration-required'});
        mock.plugin.availability.mockResolvedValue({available: true});
        expect(await huaweiTransport.availability()).toEqual({available: true});
    });
    it.each(['web', 'android', 'electron'])('never calls Huawei authorization on %s', async platform => {
        mock.platform = platform; mock.native = platform === 'android';
        expect(await huaweiTransport.availability()).toEqual({available: false, reason: 'iphone-required'});
        await huaweiTransport.cancelSync();
        expect(mock.plugin.availability).not.toHaveBeenCalled(); expect(mock.plugin.cancelSync).not.toHaveBeenCalled();
    });
    it('a missing native plugin is unavailable, never ready', async () => {
        mock.plugin.availability.mockRejectedValue(new Error('unimplemented'));
        expect(await huaweiTransport.availability()).toEqual({available: false, reason: 'configuration-required'});
    });
    it('forwards cancellation on iOS and preserves rejection for the caller', async () => {
        mock.plugin.cancelSync.mockRejectedValue(new Error('cleanup-failed'));
        await expect(huaweiTransport.cancelSync()).rejects.toThrow('cleanup-failed');
        expect(mock.plugin.cancelSync).toHaveBeenCalledOnce();
    });
});
