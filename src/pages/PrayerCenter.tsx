import { Link } from 'react-router-dom';
import { ArrowLeft, Clock3, MapPin, RefreshCw, Watch, WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { ThemeToggle } from '../components/ThemeToggle';
import { getPrayerStrings } from '../i18n/prayer';
import { prayerApiBase } from '../prayer/client';
import { usePrayerCenter } from '../prayer/usePrayerCenter';
import { clockTime, countdown } from '../prayer/protocol';
import type { HuaweiTransport } from '../prayer/huawei';
import '../styles/prayer.css';

function configuredBase() { try { return prayerApiBase(import.meta.env.VITE_PRAYER_API_BASE_URL, import.meta.env.DEV); } catch { return null; } }

export default function PrayerCenter({base = configuredBase(), transport}: {base?: string | null; transport?: HuaweiTransport} = {}) {
    const {currentLanguage} = useLanguage(), s = getPrayerStrings(currentLanguage);
    const p = usePrayerCenter(base, transport);
    const pref = p.record.preferences, next = p.view.next;
    const error = p.error === 'upstream-quota' ? s.quota : ['configuration-required','upstream-auth'].includes(p.error || '') ? s.auth : p.error === 'invalid-response' ? s.invalid : p.error === 'stale' ? s.stale : s.error;
    return <div className="prayer-page" dir={['ar','ur'].includes(currentLanguage) ? 'rtl' : 'ltr'}>
        <header className="prayer-nav"><Link to="/" aria-label={s.home}><ArrowLeft size={20}/><span>{s.home}</span></Link><ThemeToggle/></header>
        <main className="prayer-main">
            <div className="prayer-heading"><p>{s.eyebrow}</p><h1>{s.title}</h1><span>{s.intro}</span></div>
            <p className="prayer-integration">{s.integration}</p>
            {p.saveWarning && <div role="alert" className="prayer-warning"><p>{s.savedError}</p><button onClick={p.retrySave}>{s.retrySave}</button></div>}
            {!base && <p className="prayer-warning" role="status">{s.serviceMissing}</p>}
            {!p.online && <p className="prayer-warning" role="status"><WifiOff size={17}/>{s.offline}</p>}
            <section className="prayer-location" aria-label={s.city}>
                <div className="prayer-location-label"><MapPin size={18}/><span>{s.country}</span></div>
                <div className="prayer-fields">
                    <label>{s.state}<select value={pref.stateId ?? ''} disabled={!base || !p.states.length} onChange={event => p.updatePreferences({stateId:event.target.value ? Number(event.target.value) : null, cityId:null})}><option value="">{s.choose}</option>{p.states.map(place=><option key={place.id} value={place.id}>{place.name}</option>)}</select></label>
                    <label>{s.city}<select value={pref.cityId ?? ''} disabled={!base || !p.cities.length} onChange={event => p.updatePreferences({cityId:event.target.value ? Number(event.target.value) : null})}><option value="">{s.choose}</option>{p.cities.map(place=><option key={place.id} value={place.id}>{place.name}</option>)}</select></label>
                    <button className="prayer-primary" onClick={() => void p.refresh()} disabled={!base || !pref.cityId || p.loading}><RefreshCw size={17}/>{p.loading ? s.loading : s.load}</button>
                </div>
                {p.error && <p role="alert" className="prayer-error">{error}</p>}
                {p.error && base && (!p.states.length || pref.stateId && !p.cities.length) && <button onClick={p.retryPlaces}>{s.retry}</button>}
            </section>
            <div className="prayer-grid">
                <section className="prayer-focus" aria-label={s.next}>
                    <div className="prayer-focus-top"><Clock3 size={19}/><span>{p.schedule?.city.name || s.title}</span></div>
                    <p className="prayer-overline">{s.next}</p>
                    <h2>{next ? `${next.tomorrow ? s.tomorrow + ' · ' : ''}${s.names[next.index]}` : s.noTimes}</h2>
                    <p className="prayer-big-time" dir="ltr">{next ? clockTime(next.day, next.index) : '—:—'}</p>
                    <p className="prayer-countdown">{next ? `${s.remaining} · ${countdown(p.view.remaining)}` : p.view.status === 'stale' ? s.stale : p.view.status === 'ready' ? s.noNext : s.stateMissing}</p>
                    <p className="prayer-source">{s.source}</p>
                </section>
                <section className="prayer-daily" aria-labelledby="prayer-daily-title"><div className="prayer-section-title"><h2 id="prayer-daily-title">{s.daily}</h2><span>{p.view.day?.date || '—'}</span></div>
                    <dl>{s.names.map((name,index)=><div key={name} className={next?.day.date === p.view.day?.date && next?.index === index ? 'prayer-next-row' : ''}><dt>{name}</dt><dd dir="ltr">{clockTime(p.view.day,index)}</dd></div>)}</dl>
                </section>
            </div>
            <section className="prayer-watch" aria-labelledby="prayer-watch-title">
                <div className="prayer-watch-heading"><div><Watch size={23}/><h2 id="prayer-watch-title">{s.watch}</h2></div><button onClick={() => void p.connect()} disabled={!p.availability.available || p.connecting}>{p.connecting ? s.loading : s.connect}</button></div>
                {!p.availability.available && <p className="prayer-muted">{p.availability.reason === 'android-required' ? s.android : s.configureWatch}</p>}
                <p className="prayer-muted">{s.openWatch}</p>
                {p.devices.length > 0 && <label className="prayer-device-select">{s.device}<select value={p.deviceId} onChange={event=>p.setDeviceId(event.target.value)}><option value="">{s.choose}</option>{p.devices.map(device=><option value={device.id} key={device.id}>{device.name}</option>)}</select></label>}
                {p.deviceError && <p role="alert" className="prayer-error">{s.noDevices}</p>}
                <div className="prayer-watch-actions"><label className="prayer-auto"><input type="checkbox" checked={pref.automatic} onChange={event=>p.updatePreferences({automatic:event.target.checked})}/><span>{s.automatic}</span></label><button className="prayer-primary" disabled={!p.deviceId || !p.availability.available || p.view.status !== 'ready' || p.syncState === 'sending'} onClick={()=>void p.transfer()}><RefreshCw size={17}/>{p.syncState === 'sending' ? s.loading : s.sync}</button></div>
                <p className={p.syncState === 'error' ? 'prayer-error' : 'prayer-sync-status'} role={p.syncState === 'error' ? 'alert' : 'status'}>{p.syncState === 'sending' ? s.syncing : p.syncState === 'confirmed' ? s.confirmed : p.syncState === 'error' ? s.syncError : s.notSynced}</p>
                <p className="prayer-muted">{s.lastTransfer}: {p.lastConfirmation ? new Date(p.lastConfirmation).toLocaleTimeString(currentLanguage,{hour:'2-digit',minute:'2-digit'}) : s.never}</p>
            </section>
        </main>
    </div>;
}
