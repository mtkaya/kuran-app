# Birleşik yayın adayı — 11 Aralık 2026

> 16 Aralık son kontrolü ve mevcut yayın kapıları:
> [Telefon/tablet mağaza hazırlığı](../store-release/README.md).
> Aşağıdaki 11 Aralık kanıtları geçmiş kaydıdır; güncel sonuçlarla karıştırılmamalıdır.

Dal: `codex/release-reader-onboarding`. Temel: main `2390c154` (PR #25).
Bu paket main'e birleştirilmedi, mağazaya gönderilmedi. Huawei PR #24 bu
paketin dışında ve taslak kalır. Eski çalışma ağaçları/PR'lar değiştirilmedi.

## Tamamlanan uygulama işleri

- #27'nin tek UIScene açılışı ve yaşam döngüsü düzeltmesi.
- #22'nin bozuk CDN fontunu kaldırması, dürüst eski tercih açıklaması.
- #23'ün ayetleri ayıran dijital Mushaf'ı, kompakt kontrolleri, yatay tablet
  meal paneli ve 9 dilde ilk kullanım tanıtımı.
- #26'nın yerel Scheherazade New 4.500 fontu ve lisansı. Hem normal hem yeni
  dijital okuyucu bu fontu varsayılan kullanır; eski özel tercihler korunur.
- Main'deki onaylı modern amblem/açılış korunur. İlk kullanımın ilk adımı da
  aynı amblemi kullanır; eski kullanıcıların tamamlandı kaydı korunur.
- İki yerel font aynı `kuran-fonts-v2` önbelleğindedir. Ses/Mushaf/dinamik
  önbellekler korunur; başarısız önbellek yazımı başarılı font yanıtını bozmaz.

Kayıt anahtarları ve v3 şeması korunur; yalnız isteğe bağlı
`digitalArabicFont` ayarı eklenir. Ortak meal eşleştirmeleri önceki doğrulanmış
37 Türkçe aralıkla sınırlıdır; eşit metinlerden yeni aralık türetilmez.
Kur'an/meal/okunuş kaynaklarında değişiklik yoktur.

## Doğrulamalar

- Temiz `npm ci --no-audit`, üretim derlemesi başarılı.
- **44 dosya, 529 test** başarılı. Birleşim sonrası önbellek sözleşmeleri,
  dijital okuyucunun etkin fontu ve 9 dilde tanıtım regresyonları kapsanır.
- Chrome üretim önizlemesinde **19 senaryo**: iki okuyucu × iki tema ×
  mobil/tablet; 9 dilde ilk kullanım ve tekrar açmama; 320 px/48 px yazı ve
  yön değişimi; önceden ısıtılmış önbellekle çevrimdışı yeniden açılış.
  Bakara 45–46 Arapça metinleri kaynakla aynı, ortak Türkçe meal tek kopya.
- [Bayt/struktur raporu](source-integrity.json): mevcut veri dosyaları ve
  önceki Amiri fontu main ile aynı; 114 sure/6236 ayet. İçeriksel doğruluk
  iddiası veya metin düzeltmesi yapılmadı.
- iOS Release, mevcut yerel Apple Development kimliğiyle **yalnız**
  `com.arfhause.kuran.ipadtest.b4zhh5` için derlendi; imza doğrulandı.
  Mevcut “Quran iPad Test” 1.0.9 (12), silinmeden **1.0.9 (13)** ile güncellendi.
- Kurulumdan önce test kopyasının WebKit, Documents ve Preferences alanları
  yerelde kopyalandı. WebKit SQLite kaydındaki `kuran-app-data`, kurulum
  sonrası/açılış öncesi birebir aynı. Bu, tam cihaz yedeği değildir.
- Fiziksel iPad ilk açılış girişimi cihaz kilidi nedeniyle reddedildi;
  **yeni ekranın cihazda görünmesi henüz doğrulanmış sayılmaz**.
- Android `:app:bundleRelease :app:testDebugUnitTest`: başarılı (319 görev).
  AAB'nin **imzasız** olduğu `jarsigner -verify` ile doğrulandı. Yerel üretim
  anahtarı bu çalışma ağaçlarında bağlı değil; yeni anahtar oluşturulmadı.
- Her iki native paketteki **159 web dosyası**, doğrulanan `dist/` ile bayt
  düzeyinde aynı; eski web derlemesi paketlenmedi.

Ham günlükler ve cihaz verileri yalnız yerel özel çalışma dizinindedir;
depoya/PR'a eklenmez. Üretim iPad uygulaması okunmadı/değiştirilmedi.

## Görseller ve mağaza hazırlığı

[Yeni paket](../../design/store-assets/release-reader-20261211/manifest.json):
9 dilde **36 PNG**, son dijital okuyucudan çekildi. Eski paket silinmedi.
Kaynak metinler görüntüde doğrudan uygulamadan gelir; pazarlama alanına ayet
yazılmadı veya görsel üretimiyle ayet oluşturulmadı. Her PNG'nin boyutu/hash'i,
her dilin metin eşitliği ve taşmaması test edilir.

Boyutlar: iPhone 1179×2556, iPad 2732×2048, Play telefon 1080×1920,
Play tanıtım 1024×500. Bunlar **tarayıcıdan alınmış kompozisyonlardır**;
native cihaz sertifikasyonu veya ana dil editörü onayı değildir. Huawei/vakit
eşitleme veya çevrimdışı ses vaadi içermez.

Uygulamadaki gizlilik bağlantısı
[GitHub Pages gizlilik sayfası](https://mtkaya.github.io/kuran-app/privacy-policy.html)
bu Mac'ten HTTP 200 döndü. Bu sayfa HTML/JS ile
[asıl politika sayfasına](https://arfhause.com/kuran/privacy.html) yönlenir;
asıl adres de HTTP 200 döndü. İçeriğin App Privacy/Data safety beyanlarıyla ve
mevcut mağaza alanlarıyla uyuşması hesap üzerinde ayrıca kontrol edilmeli.

## Yayından önce kalan kapılar

1. iPad'i açıp yeni test kopyasının ekranını doğrula. Sonra gerçek iPhone,
   Android telefon/tablet, VoiceOver/TalkBack, arka plan ses ve kesinti testleri.
   Tarayıcı/sahte kayıt testleri bunların yerine geçmez.
2. App Store Connect/Play Console'daki **son yüklenen** build/versionCode ve
   mevcut sürümü oku; ancak sonra yeni yayın numarası belirle. Kaynak üretim
   sürümü bu pakette artırılmadı. iPad test build 13 üretim build'i değildir.
3. Apple dağıtım kimliği/profili ya da doğrulanmış Xcode Cloud iş akışı;
   Android mevcut upload anahtarı güvenli yerel yapılandırmayla bağlanmalı.
   Bu Mac'teki geliştirme imzası App Store dağıtım imzası değildir.
4. Dokuz dilde mağaza görselleri/metinleri son sahip/editör kontrolünden
   geçmeli; gizlilik, yaş derecesi, destek URL'si ve ülke listesi doğrulanmalı.
5. İncelemeden sonra onaylı commit için imzalı dağıtım çıktıları üret;
   önce TestFlight/Play internal testing. Main birleştirme ve üretim gönderimi
   ayrı onay bekler. PR #24 taslak kalır.

Bu kapılar açıkken “mağazaya gönderilmeye tamamen hazır” iddiası yapılmaz.

## Tekrarlanabilir kontroller

```sh
npm ci --no-audit
npm run test:run
npm run build
node scripts/verify-release-integrity.mjs 2390c154b661b65e25c946309d59e786d47ff512
npm run preview -- --host 127.0.0.1 --port 4192 --strictPort
```

Başka terminalde mevcut Playwright kurulumunu `PLAYWRIGHT_MODULE` ile verip
`PREVIEW_URL=http://127.0.0.1:4192 QA_OUT_DIR=<özel-yeni-dizin>` ortamıyla
`node scripts/verify-release-reader.mjs` çalıştırın. Görseller için
`READER_MODE=digital OUT_DIR=<henüz-olmayan-yeni-dizin>` ortamıyla
`node scripts/prepare-brand-stores.mjs` çalıştırın. Hesap/cihaz verisi okunmaz,
dosya silinmez, mağazaya yükleme yapılmaz.
