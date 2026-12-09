package com.arfhause.quran;

/** Pure JVM part of the native acknowledgement gate. */
final class PrayerAckIdentity {
    private final String id;
    private final long revision;
    PrayerAckIdentity(String id, long revision) { this.id = id; this.revision = revision; }
    boolean matches(int version, String kind, String packetId, long packetRevision) {
        return version == 1 && "ack".equals(kind) && id.equals(packetId) && revision == packetRevision;
    }
    static boolean stored(String status) { return "stored".equals(status); }
}
