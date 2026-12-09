package com.arfhause.quran;

import org.junit.Test;
import static org.junit.Assert.*;

public class PrayerAckIdentityTest {
    @Test public void acceptsOnlyThisTransactionAndVersion() {
        PrayerAckIdentity identity = new PrayerAckIdentity("transaction-a", 123L);
        assertTrue(identity.matches(1,"ack","transaction-a",123L));
        assertFalse(identity.matches(2,"ack","transaction-a",123L));
        assertFalse(identity.matches(1,"schedule","transaction-a",123L));
        assertFalse(identity.matches(1,"ack","transaction-b",123L));
        assertFalse(identity.matches(1,"ack","transaction-a",122L));
    }
    @Test public void transportSuccessIsNotStorageConfirmation() {
        assertTrue(PrayerAckIdentity.stored("stored"));
        assertFalse(PrayerAckIdentity.stored("sent"));
        assertFalse(PrayerAckIdentity.stored("storage-error"));
        assertFalse(PrayerAckIdentity.stored(null));
    }
}
