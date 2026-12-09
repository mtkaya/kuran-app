package com.arfhause.quran;

import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.huawei.wearengine.HiWear;
import com.huawei.wearengine.auth.AuthCallback;
import com.huawei.wearengine.auth.Permission;
import com.huawei.wearengine.device.Device;
import com.huawei.wearengine.p2p.Message;
import com.huawei.wearengine.p2p.P2pClient;
import com.huawei.wearengine.p2p.Receiver;
import com.huawei.wearengine.p2p.SendCallback;
import org.json.JSONObject;
import java.nio.charset.StandardCharsets;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.atomic.AtomicBoolean;

/** Foreground P2P bridge. A successful SDK send is NOT a successful sync. */
@CapacitorPlugin(name = "HuaweiPrayer")
public class HuaweiPrayerPlugin extends Plugin {
    private final Handler main = new Handler(Looper.getMainLooper());
    private final ConcurrentHashMap<String, Device> devices = new ConcurrentHashMap<>();
    private final Set<Guard> calls = ConcurrentHashMap.newKeySet();
    private Transfer transfer;
    private volatile boolean destroyed;
    private volatile boolean foreground = true;

    private boolean configured() {
        return !BuildConfig.HUAWEI_APP_ID.isEmpty() && BuildConfig.HUAWEI_WATCH_FINGERPRINT.startsWith(BuildConfig.HUAWEI_WATCH_BUNDLE + "_") && BuildConfig.HUAWEI_WATCH_FINGERPRINT.length() <= 127;
    }
    private P2pClient client() {
        return HiWear.getP2pClient(getContext()).setPeerPkgName(BuildConfig.HUAWEI_WATCH_BUNDLE).setPeerFingerPrint(BuildConfig.HUAWEI_WATCH_FINGERPRINT);
    }
    private final class Guard {
        final PluginCall call;
        final AtomicBoolean done = new AtomicBoolean(false);
        final Runnable timeout;
        Guard(PluginCall call, int milliseconds) {
            this.call = call;
            timeout = () -> reject("timeout");
            calls.add(this); main.postDelayed(timeout, milliseconds);
        }
        void resolve(JSObject value) { if (done.compareAndSet(false, true)) { main.removeCallbacks(timeout); calls.remove(this); call.resolve(value); } }
        void reject(String code) { if (done.compareAndSet(false, true)) { main.removeCallbacks(timeout); calls.remove(this); call.reject("Huawei prayer operation: " + code, code); } }
    }
    private final class Transfer {
        final Guard guard;
        final Device device;
        final JSONObject packet;
        final String payload;
        final P2pClient client;
        Receiver receiver;
        Runnable timeout;
        Transfer(PluginCall call, Device device, JSONObject packet, String payload) {
            this.device = device; this.packet = packet; this.payload = payload; this.client = client(); this.guard = new Guard(call, 25000);
        }
    }

    @PluginMethod
    public void availability(PluginCall call) {
        JSObject value = new JSObject(); value.put("available", configured());
        if (!configured()) value.put("reason", "configuration-required");
        call.resolve(value);
    }

    @PluginMethod
    public void devices(PluginCall call) {
        main.post(() -> {
            if (destroyed || !configured()) { call.reject("Huawei configuration required", "configuration-required"); return; }
            if (calls.size() >= 4) { call.reject("Busy", "busy"); return; }
            Guard guard = new Guard(call, 45000);
            try {
                HiWear.getAuthClient(getActivity()).requestPermission(new AuthCallback() {
                    @Override public void onOk(Permission[] granted) {
                        if (guard.done.get() || destroyed) return;
                        boolean allowed = false;
                        if (granted != null) for (Permission permission : granted) if (Permission.DEVICE_MANAGER.getName().equals(permission.getName())) allowed = true;
                        if (!allowed) { guard.reject("permission-denied"); return; }
                        try { HiWear.getDeviceClient(getActivity()).getCommonDevice().addOnSuccessListener(list -> {
                            if (guard.done.get() || destroyed) return;
                            JSArray result = new JSArray(); devices.clear();
                            if (list != null) for (Device device : list) {
                                if (!device.isConnected() || device.getP2pCapability() != Device.DEVICE_CAPABILITY_SUPPORT || device.getUuid() == null) continue;
                                devices.put(device.getUuid(), device);
                                JSObject item = new JSObject(); item.put("id", device.getUuid()); item.put("name", device.getName() == null ? "Huawei watch" : device.getName()); result.put(item);
                            }
                            JSObject value = new JSObject(); value.put("devices", result); guard.resolve(value);
                        }).addOnFailureListener(error -> guard.reject("device-query-failed")); }
                        catch (Exception error) { guard.reject("device-query-failed"); }
                    }
                    @Override public void onCancel() { guard.reject("permission-denied"); }
                }, Permission.DEVICE_MANAGER).addOnFailureListener(error -> guard.reject("authorization-failed"));
            } catch (Exception error) { guard.reject("authorization-failed"); }
        });
    }

    @PluginMethod
    public void sync(PluginCall call) {
        final String payload = call.getString("payload", "");
        final String id = call.getString("deviceId", "");
        final JSONObject packet;
        try {
            if (payload.getBytes(StandardCharsets.UTF_8).length > 1024) throw new IllegalArgumentException();
            packet = new JSONObject(payload);
            if (packet.getInt("v") != 1 || !packet.getString("kind").equals("schedule") || !packet.getString("source").equals("diyanet") || !packet.getString("zone").equals("Europe/Istanbul") || !packet.getString("id").matches("[a-zA-Z0-9-]{16,64}") || packet.getLong("rev") <= 0 || packet.getJSONArray("days").length() < 1 || packet.getJSONArray("days").length() > 7) throw new IllegalArgumentException();
        } catch (Exception error) { call.reject("Invalid prayer packet", "invalid-packet"); return; }
        main.post(() -> {
            if (destroyed || !configured()) { call.reject("Huawei configuration required", "configuration-required"); return; }
            if (!foreground) { call.reject("Foreground required", "foreground-required"); return; }
            if (transfer != null) { call.reject("Transfer already in progress", "busy"); return; }
            Device device = devices.get(id);
            if (device == null || !device.isConnected()) { call.reject("Connected device required", "disconnected"); return; }
            try {
                Transfer current = new Transfer(call, device, packet, payload); transfer = current;
                PrayerAckIdentity identity = new PrayerAckIdentity(packet.getString("id"),packet.getLong("rev"));
                current.timeout = () -> finish(current, "ack-timeout", null);
                main.postDelayed(current.timeout, 20000);
                current.receiver = message -> main.post(() -> {
                    if (transfer != current || message.getType() != Message.MESSAGE_TYPE_DATA || message.getData() == null || message.getData().length > 1024) return;
                    try {
                        JSONObject ack = new JSONObject(new String(message.getData(), StandardCharsets.UTF_8));
                        if (!identity.matches(ack.optInt("v"),ack.optString("kind"),ack.optString("id"),ack.optLong("rev"))) return;
                        if (!PrayerAckIdentity.stored(ack.optString("status"))) { finish(current, "watch-rejected", null); return; }
                        finish(current, null, ack);
                    } catch (Exception ignored) { /* Unrelated or malformed acknowledgements cannot confirm a transfer. */ }
                });
                current.client.isAppInstalled(device, BuildConfig.HUAWEI_WATCH_BUNDLE).addOnSuccessListener(installed -> main.post(() -> {
                    if (transfer != current) return;
                    if (!installed) { finish(current, "watch-app-missing", null); return; }
                    registerAndSend(current);
                })).addOnFailureListener(error -> main.post(() -> finish(current, "watch-query-failed", null)));
            } catch (Exception error) { if (transfer != null) finish(transfer, "sdk-failed", null); else call.reject("Huawei SDK failure", "sdk-failed"); }
        });
    }

    private void registerAndSend(Transfer current) {
        try {
            current.client.registerReceiver(current.device,current.receiver)
                .addOnSuccessListener(unused -> main.post(() -> sendRegistered(current)))
                .addOnFailureListener(error -> main.post(() -> finish(current,"receiver-failed",null)));
        } catch (Exception error) { finish(current,"receiver-failed",null); }
    }
    private void sendRegistered(Transfer current) {
        if (transfer != current) {
            try { current.client.unregisterReceiver(current.receiver).addOnFailureListener(ignored -> {}); } catch (Exception ignored) { }
            return;
        }
        try {
            Message message = new Message.Builder().setPayload(current.payload.getBytes(StandardCharsets.UTF_8)).build();
            current.client.send(current.device,message,new SendCallback() {
                @Override public void onSendProgress(long progress) { }
                @Override public void onSendResult(int code) { if(code != 207) main.post(() -> finish(current,"send-failed",null)); }
            }).addOnFailureListener(error -> main.post(() -> finish(current,"send-failed",null)));
        } catch (Exception error) { finish(current,"send-failed",null); }
    }

    private void finish(Transfer current, String error, JSONObject ack) {
        if (transfer != current) return;
        transfer = null; main.removeCallbacks(current.timeout);
        try { if (current.receiver != null) current.client.unregisterReceiver(current.receiver).addOnFailureListener(ignored -> {}); } catch (Exception ignored) { }
        if (error != null) current.guard.reject(error);
        else { JSObject result = new JSObject(); result.put("ack", ack); current.guard.resolve(result); }
    }
    @PluginMethod
    public void cancelSync(PluginCall call) { main.post(() -> { if (transfer != null) finish(transfer, "cancelled", null); call.resolve(); }); }
    @Override
    protected void handleOnPause() {
        foreground = false;
        main.post(() -> { if (transfer != null) finish(transfer, "cancelled", null); });
        super.handleOnPause();
    }
    @Override
    protected void handleOnResume() { foreground = true; super.handleOnResume(); }
    @Override
    protected void handleOnDestroy() {
        destroyed = true;
        main.post(() -> { if (transfer != null) finish(transfer, "cancelled", null); for (Guard guard : calls) guard.reject("cancelled"); devices.clear(); });
        super.handleOnDestroy();
    }
}
