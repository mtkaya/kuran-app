import { AYAH_MARKER_COORDINATE_SPACE, type AyahImageMarker } from '../utils/ayahImageMarkers';

/** Non-interactive live audio cursor; deliberately unrelated to saved pins. */
export function MushafAudioMarker({ marker }: { marker: AyahImageMarker }) {
    const { width, height } = AYAH_MARKER_COORDINATE_SPACE;
    const ellipse = { cx: marker.x + marker.width / 2, cy: marker.y + marker.height / 2,
        rx: marker.width / 2 + 5, ry: marker.height / 2 + 5 };
    return <svg viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid meet"
        aria-hidden="true" focusable="false" data-audio-marker={`${marker.surah}:${marker.ayah}`}
        data-image-page={marker.page}
        className="pointer-events-none absolute inset-0 z-10 h-full w-full overflow-visible">
        <ellipse {...ellipse} fill="none" stroke="white" strokeWidth="5" vectorEffect="non-scaling-stroke" />
        <ellipse {...ellipse} fill="none" stroke="#0284c7" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
    </svg>;
}
