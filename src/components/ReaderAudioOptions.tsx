import { Square } from 'lucide-react';
import { useAudioStore } from '../store/audioStore';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import { getReaderStrings } from '../i18n/readerStrings';

export function ReaderAudioOptions() {
    const audio = useAudioStore();
    const { currentLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage), labels = getReaderStrings(currentLanguage);
    if (!audio.surahName) return null;
    const time = (seconds: number) => {
        const safe = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
        return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, '0')}`;
    };
    return <section className="reader-audio-options" aria-label={ui.play}>
        <p>{audio.surahName} · {ui.verses} {audio.currentAyahNumber}</p>
        <input type="range" min={0} max={100} value={audio.progress} disabled={!audio.duration}
            aria-label={`${audio.surahName} ${ui.play}`} onChange={event => audio.seekTo(Number(event.target.value))} />
        <p className="reader-audio-times"><span>{time(audio.currentTime)}</span><span>{time(audio.duration)}</span></p>
        <label>{ui.playbackSpeed}<select value={audio.playbackRate} onChange={event => audio.setPlaybackRate(Number(event.target.value))}>
            {[0.5, 0.75, 1, 1.25, 1.5, 2].map(rate => <option key={rate} value={rate}>{rate}×</option>)}
        </select></label>
        {audio.memorization ? <button type="button" className="reader-menu-action" onClick={audio.stopMemorization}><Square size={18} />{ui.drillStop} · {audio.memorizationRepeat}/{audio.memorization.repeatCount}</button> :
            <label>{ui.repeatNone}<select value={audio.repeatMode} onChange={event => audio.setRepeatMode(event.target.value as 'none' | 'ayah' | 'surah')}>
                <option value="none">{ui.repeatNone}</option><option value="ayah">{ui.repeatAyah}</option><option value="surah">{ui.repeatSurah}</option>
            </select></label>}
        <button type="button" className="reader-menu-action" onClick={audio.stop}><Square size={18} />{labels.stopAudio}</button>
    </section>;
}
