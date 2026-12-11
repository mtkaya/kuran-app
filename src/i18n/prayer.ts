import type { LanguageCode } from '../context/LanguageContext';
const en = {
    title:'Prayer times', eyebrow:'MY WATCH', home:'Reading center', source:'Official Diyanet · Awqat Salah',
    intro:'Your phone keeps the times. Your watch keeps them close.', country:'Türkiye · Europe/Istanbul', state:'Province', city:'District / city', choose:'Choose', loading:'Loading…',
    retry:'Retry', serviceMissing:'The prayer-time service has not been configured yet. No times are generated.',
    stateMissing:'Choose a province and district to load official times.', load:'Refresh times', next:'NEXT TIME', tomorrow:'Tomorrow', remaining:'Remaining', noTimes:'Waiting for times',
    stale:'Times are not current. Refresh on your phone; the countdown is hidden.', noNext:'Refresh for the next day’s times.', daily:'Daily times',
    watch:'Huawei watch', connect:'Find my watch', device:'Paired watch', noDevices:'No connected, P2P-compatible watch found. Check Huawei Health.',
    configureWatch:'Huawei iOS service approval, native authorization configuration and a signed watch app are required.', iphone:'Watch sync requires the native iPhone app, not a browser or Android.',
    openWatch:'Target: iPhone + WATCH FIT 4. Install and open the watch companion first. Huawei’s compatible-device list must also include your watch; AppGallery alone is not proof of P2P support.',
    automatic:'Automatically sync while this app is open', sync:'Sync to watch', syncing:'Waiting for the watch’s save confirmation…', confirmed:'The watch confirmed that these times were saved.',
    notSynced:'These times have not been confirmed by the watch.', syncError:'The watch has not confirmed saving. Check the connection and retry; it may have received the data.',
    savedError:'Changes could not be saved on this phone. Keep this screen open and retry.', retrySave:'Save again', error:'Times could not be loaded. Existing valid times are kept.',
    quota:'The service quota is unavailable. Retry later.', auth:'Diyanet access has not been configured or approved.', invalid:'The service returned incomplete or invalid times. They were not applied.',
    offline:'Offline · Showing only previously downloaded times for this location.', integration:'Integration build · Live Diyanet and physical watch tests have not been performed.',
    scheduleDate:'Date', lastTransfer:'Last confirmation', never:'None', close:'Back', names:['Fajr','Sunrise','Dhuhr','Asr','Maghrib','Isha'],
};
type PrayerStrings = typeof en;
const tr: PrayerStrings = {
    title:'Namaz vakitleri', eyebrow:'SAATİM', home:'Okuma merkezi', source:'Resmî Diyanet · Awqat Salah',
    intro:'Vakitler telefonunda, her an bileğinde.', country:'Türkiye · Europe/Istanbul', state:'İl', city:'İlçe / şehir', choose:'Seç', loading:'Yükleniyor…',
    retry:'Yeniden dene', serviceMissing:'Namaz vakti hizmeti henüz yapılandırılmadı. Vakit üretilmiyor.',
    stateMissing:'Resmî vakitleri yüklemek için il ve ilçe seç.', load:'Vakitleri yenile', next:'SONRAKİ VAKİT', tomorrow:'Yarın', remaining:'Kalan süre', noTimes:'Vakit bekleniyor',
    stale:'Vakitler güncel değil. Telefondan yenile; geri sayım gösterilmiyor.', noNext:'Sonraki günün vakitleri için yenile.', daily:'Günlük vakitler',
    watch:'Huawei saatim', connect:'Saatimi bul', device:'Eşleştirilmiş saat', noDevices:'Bağlı ve P2P uyumlu saat bulunamadı. Huawei Health bağlantısını kontrol et.',
    configureWatch:'Huawei iOS servis onayı, yerel yetkilendirme yapılandırması ve imzalı saat uygulaması gerekiyor.', iphone:'Saat eşitlemesi tarayıcı veya Android değil, yerel iPhone uygulaması gerektirir.',
    openWatch:'Hedef: iPhone + WATCH FIT 4. Önce saat uygulamasını yükleyip aç. Saatin Huawei uyumlu cihaz listesinde de görünmesi gerekir; yalnız AppGallery olması P2P desteğini kanıtlamaz.',
    automatic:'Bu uygulama açıkken otomatik eşitle', sync:'Saate eşitle', syncing:'Saatin kaydetme onayı bekleniyor…', confirmed:'Saat, bu vakitleri kaydettiğini onayladı.',
    notSynced:'Bu vakitlerin saate kaydedildiği henüz onaylanmadı.', syncError:'Saatten kaydetme onayı gelmedi. Veriler ulaşmış olabilir; bağlantıyı kontrol edip yeniden dene.',
    savedError:'Değişiklikler bu telefona kaydedilemedi. Ekranı açık tutup yeniden kaydet.', retrySave:'Yeniden kaydet', error:'Vakitler yüklenemedi. Eldeki geçerli vakitler korunuyor.',
    quota:'Hizmet kotası kullanılamıyor. Daha sonra yeniden dene.', auth:'Diyanet erişimi henüz yapılandırılmadı veya onaylanmadı.', invalid:'Hizmet eksik veya geçersiz vakit döndürdü. Veriler uygulanmadı.',
    offline:'Çevrimdışı · Yalnızca bu konum için önceden indirilen vakitler gösteriliyor.', integration:'Entegrasyon sürümü · Canlı Diyanet ve fiziksel saat testleri yapılmadı.',
    scheduleDate:'Tarih', lastTransfer:'Son onay', never:'Yok', close:'Geri', names:['İmsak','Güneş','Öğle','İkindi','Akşam','Yatsı'],
};
export const getPrayerStrings = (language: LanguageCode): PrayerStrings => language === 'tr' ? tr : en;
