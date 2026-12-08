// Reading Position Store
import { create } from 'zustand';
import { ReadingPosition } from '../storage/types';
import { getLastRead, saveLastRead, getReadingMarker, saveReadingMarker, asAutomaticPosition } from '../storage/storage';

interface ReadingState {
    lastRead: ReadingPosition | null;
    readingMarker: ReadingPosition | null;
    setLastRead: (position: ReadingPosition) => void;
    clearLastRead: () => void;
    setReadingMarker: (position: ReadingPosition) => void;
    clearReadingMarker: () => void;
    hydrate: () => void;
}

export const useReadingStore = create<ReadingState>((set) => ({
    lastRead: null,
    readingMarker: null,

    setLastRead: (position) => {
        const positionWithTime = { ...asAutomaticPosition(position), timestamp: Date.now() };
        set({ lastRead: positionWithTime });
        saveLastRead(positionWithTime);
    },

    clearLastRead: () => {
        set({ lastRead: null });
        saveLastRead(null);
    },

    setReadingMarker: (position) => {
        const readingMarker = { ...position, manual: true, timestamp: Date.now() };
        set({ readingMarker });
        saveReadingMarker(readingMarker);
    },

    clearReadingMarker: () => {
        set({ readingMarker: null });
        saveReadingMarker(null);
    },

    hydrate: () => {
        const lastRead = getLastRead();
        set({ lastRead, readingMarker: getReadingMarker() });
    },
}));
