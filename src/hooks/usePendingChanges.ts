import { useSyncExternalStore } from 'react';
import { hasPendingChanges, subscribeToPersistence } from '../storage/storage';

export function usePendingChanges(): boolean {
    return useSyncExternalStore(subscribeToPersistence, hasPendingChanges, () => false);
}
