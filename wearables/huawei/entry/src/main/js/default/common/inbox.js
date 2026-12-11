import { isSchedule, scheduleView, utf8Length } from './protocol.js';

// Dependency-injected so storage failures/reordering can be regression-tested without a watch.
export function createInbox(storage, send, onChange, now) {
  var current = null, ready = false, writing = false, disposed = false, activeSlot = -1;
  var slots = ['quran-prayer-a-v1','quran-prayer-b-v1'];
  var clock = now || function () { return Date.now(); };
  // A torn inactive-slot write must not destroy the last valid offline schedule.
  function checksum(text) {
    var hash = 2166136261;
    for (var i = 0; i < text.length; i++) { hash ^= text.charCodeAt(i); hash += (hash << 1) + (hash << 4) + (hash << 7) + (hash << 8) + (hash << 24); }
    return String(hash >>> 0);
  }
  function encode(packet) { var body = JSON.stringify(packet); return JSON.stringify({body:body, checksum:checksum(body)}); }
  function decode(value) {
    var envelope = JSON.parse(value);
    if (typeof envelope.body !== 'string' || envelope.checksum !== checksum(envelope.body)) throw new Error('invalid');
    var packet = JSON.parse(envelope.body);
    if (!isSchedule(packet)) throw new Error('invalid');
    return packet;
  }
  function ack(packet, status) {
    if (!disposed) send(JSON.stringify({v:1, kind:'ack', id:packet.id, rev:packet.rev, status:status}));
  }
  return {
    load: function (done) {
      var readError = false;
      function read(index) {
        if (disposed) return;
        if (index === 2) { ready = true; onChange(current, readError ? 'read-error' : null); done(); return; }
        storage.get({key:slots[index],default:'',success:function (value) {
          if (value) {
            try { var parsed = decode(value); if (!current || parsed.rev > current.rev) { current = parsed; activeSlot = index; } }
            catch (error) { readError = true; }
          }
          read(index + 1);
        },fail:function () { readError = true; read(index + 1); }});
      }
      read(0);
    },
    receive: function (text) {
      if (disposed || !ready || typeof text !== 'string' || utf8Length(text) > 1024) return;
      var packet;
      try { packet = JSON.parse(text); } catch (error) { return; }
      if (!isSchedule(packet)) return;
      if (scheduleView(packet, clock()).status !== 'ready' || packet.rev > clock() + 300000) { ack(packet, 'stale'); return; }
      if (current && packet.rev < current.rev) { ack(packet, 'older'); return; }
      if (current && packet.rev === current.rev) {
        ack(packet, JSON.stringify(packet) === JSON.stringify(current) ? 'stored' : 'conflict'); return;
      }
      if (writing) { ack(packet, 'busy'); return; }
      writing = true;
      var serialized = encode(packet), targetSlot = activeSlot === 0 ? 1 : 0, key = slots[targetSlot];
      storage.set({key:key, value:serialized, success:function () {
        // Read back before acknowledging, so a successful callback alone cannot hide a partial write.
        storage.get({key:key, default:'', success:function (value) {
          writing = false;
          if (disposed) return;
          if (value !== serialized) { ack(packet, 'storage-error'); onChange(current, 'storage-error'); return; }
          current = packet; activeSlot = targetSlot; onChange(current, null); ack(packet, 'stored');
        }, fail:function () { writing = false; if (!disposed) { ack(packet, 'storage-error'); onChange(current, 'storage-error'); } }});
      }, fail:function () { writing = false; if (!disposed) { ack(packet, 'storage-error'); onChange(current, 'storage-error'); } }});
    },
    dispose: function () { disposed = true; },
  };
}
