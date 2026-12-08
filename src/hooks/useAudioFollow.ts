import { useCallback, useEffect, useState } from 'react';

// Audio can move the page only while playing and while the reader has opted
// into following. Manual page turns suspend following until explicitly resumed.
export function useAudioFollow(
    audioPage: number | null,
    isPlaying: boolean,
    onFollowPage: (page: number) => void,
    initiallyFollowing = true
) {
    const [isFollowing, setIsFollowing] = useState(initiallyFollowing);
    const stopFollowing = useCallback(() => setIsFollowing(false), []);

    useEffect(() => {
        if (isFollowing && isPlaying && audioPage !== null) {
            onFollowPage(audioPage);
        }
    }, [audioPage, isPlaying, isFollowing, onFollowPage]);

    return { isFollowing, setIsFollowing, stopFollowing };
}
