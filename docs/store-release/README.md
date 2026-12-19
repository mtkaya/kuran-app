# Telefon ve tablet yayın hazırlığı — 16 Aralık 2026

> **Diyanet ayet numarası işaretçisi / (26):** [6236 konumun doğrulaması, regresyonlar ve cihaz durumu](diyanet-ayah-markers-20261219.md). Sabit işaret ayrıdır; metinler/kayıt şeması değişmedi. PR #24 taslak.

> **iPad Dinle sonrası kararma / (24):** [Düzeltme, kayıt kontrolü ve cihaz bağlantı durumu](ipad-spread-visibility-20261219.md).

> **Diyanet Mushaf takibi / iPad (23):** [Doğrulanmış sayfa–ayet indeksi ve test raporu](diyanet-page-index-20261219.md).

> **19 Aralık güncellemesi:** Intro/arayüz dilleri ve yeni anahtarla imzalı
> Android internal test paketi için [takip raporu](intro-internal-20261219.md).
> **17 Aralık:** App Store **1.0.10 (16)** incelemeye gönderildi; son doğrulanan
> durum Waiting for Review, manuel yayın. [Gönderim raporu](appstore-20261217.md).
> Aşağıdaki 16 Aralık metni geçmiş kontroldür; sonraki anahtar sıfırlama ve
> App Store oturumu gelişmelerinden önceki durumu anlatır.

PR #28 / `codex/release-reader-onboarding`; temel main `2390c154`.
Huawei kapsam dışıdır. PR #24 taslak ve değişmeden kalır.

**Durum: teknik ön kontroller geçti; mağazaya gönderim hâlâ engelli.**
Hiçbir paket yüklenmedi, mağaza alanı kaydedilmedi, anahtar sıfırlaması
başlatılmadı ve main'e birleştirme yapılmadı.

## Bu tur tamamlananlar

- Git bağlantısı silinmiş geçici dizine işaret eden eski çalışma ağaçları
  korundu. PR başı GitHub'dan yeni, kalıcı Git deposuna alındı; eski yerel
  değişiklikler taşınmadı veya silinmedi. Main ve PR başı değişmemişti.
- Temiz `npm ci --no-audit`, `npm run build` başarılı.
- **45 dosya / 536 test** başarılı. Yeni testler yerel dışa aktarmayı,
  mevcut arşivin korunmasını, geçersiz hedefin reddini, gizli dosyaların
  Git dışında kalmasını, dokuz dilde notları ve doğrulanmış Play kodunu kapsar.
- Yerel Chrome önizlemesinde **19 senaryo** tekrar geçti: normal/dijital,
  açık/koyu, mobil/tablet; dokuz dilde intro; büyük font/yön değişimi;
  ısıtılmış önbellekle çevrimdışı açılış ve iki yerel font.
- `verify-release-integrity.mjs origin/main`: **28 veri dosyası ve eski Amiri
  fontu bayt düzeyinde aynı**; 114 sure / 6236 ayet yapısal kontrolü geçti.
  Ayet, meal veya okunuş düzenlenmedi; içeriksel doğruluk iddiası yok.
- `npx cap sync` ile iki native hedef güncel web çıktısıyla eşitlendi.
- Android `:app:bundleRelease :app:testDebugUnitTest` başarılı; 319 görev.
  AAB **imzasız**: Gradle'daki `signReleaseBundle` görev adı, imza kanıtı
  değildir. `jarsigner -verify` ayrıca imzasız olduğunu gösterdi.
- iOS Release arşivi derlendi. Doğrudan manuel imzalama, mevcut profilin Xcode
  yönetimli olması nedeniyle; otomatik arşive dağıtım kimliği zorlamak da
  çakışan ayarlar nedeniyle reddedildi. İki hata günlüğü korundu.
- İmzasız arşivden **yerel** App Store dışa aktarması başarılı oldu. Üretilen
  IPA, `codesign --verify --deep --strict` kontrolünü geçti; Apple dağıtım
  zinciri ve üretim bundle kimliği doğrulandı. **Bu 1.0.9 (11) yalnız imzalama
  ön kontrolüdür; yükleme adayı değildir.** Son App Store numarası okunamadı.
- iPhone 18 Pro ve iPad Pro simülatörlerinde ayrı
  `com.arfhause.kuran.releaseqa20261216` test kopyası kuruldu/açıldı; yeni intro
  ekranda görüldü. Üretim veya önceki test uygulamaları silinmedi.
  Bu, fiziksel cihaz, eski mağaza sürümünden yükseltme, VoiceOver/TalkBack
  veya arka plan ses testi değildir.
- IPA ve AAB içindeki **775 web dosyası** dist ile bayt düzeyinde aynı.
  AAB içinde `.so` yok. Tekrarlanabilir araç:
  `scripts/verify-native-web-assets.mjs`.
- SPM'nin zaten gerekli olan `ion-ios-filesystem` 2.0.1 sürümü kilit dosyasına
  alındı; Capacitor 8.0.0'da kaldı. Yeni sürüm aralığı eklenmedi.

## Sürümler: iki mağaza kimliği farklıdır

| Hedef | Üretim kimliği | Bu tur doğrulanan durum |
|---|---|---|
| Google Play telefon/tablet | `com.arfhause.holyquran.indexed` | Tüm 7 yüklenmiş paket arasında en yüksek kod 9; üretim 1.0.9 (9). Yeni aday 1.0.10 (10). |
| App Store iPhone/iPad | `com.arfhause.kuran.multilang` | Oturum açılması bekleniyor. Kaynaktaki 1.0.9 (11) artırılmadı; yalnız yerel imza ön kontrolünde kullanıldı. |

Google Play'deki `com.arfhause.kuran.multilang` başka bir kapalı test kaydıdır;
üretim Android kaydı yerine kullanılmamalıdır. Yedi paketlik salt okunur liste
ve kapılar [store-evidence.json](store-evidence.json) içinde özetlenir.

## Yayın araçlarında düzeltilen iki güvenlik sorunu

1. `build-ios-archive.sh` artık eski hedefi silmez; mevcut dosya, dizin veya
   sembolik bağlantı varsa web derlemesi başlamadan reddeder. Geçersiz uzantı
   da reddedilir. Profil/sertifika oluşturabilen `-allowProvisioningUpdates`
   varsayılan değildir; ancak açık `ALLOW_PROVISIONING_UPDATES=1` seçimiyle
   kullanılır. İmzalı arşiv ayrıca codesign ile doğrulanır.
2. `ios-export-options.plist` artık `destination=export` kullanır. Yerel IPA
   üretimi mağazaya **yüklemez**; eski `destination=upload` kaldırıldı.

P8/profil/IPA/AAB/arşiv, tarayıcı oturumu ve yerel raporlar Git dışında tutulur.
Kimlik bilgileri komut argümanına, belgeye veya PR'a eklenmez.

## Görseller ve metinler

- [Mevcut son paket](../../design/store-assets/release-reader-20261211/manifest.json):
  9 dil / 36 PNG. Hash, kaynak metin eşitliği, taşma, boyut ve alfa kontrolleri
  testlerde tekrar geçti. UI kaynakları bu tur değiştirilmedi.
- iPhone 1179×2556, iPad 2732×2048, Play telefon 1080×1920, tanıtım 1024×500.
  Bunlar tarayıcı kompozisyonudur, native cihaz görüntüsü diye sunulmaz.
- [Dokuz dilde yenilikler taslağı](whats-new.json) her dilde 500 karakteri aşmaz;
  saat, canlı namaz vakti, çevrimdışı ses veya test edilmemiş özellik vaadi yoktur.
  Ana dil editörü/sahip onayı verilmiş sayılmaz.
- Gizlilik adresleri bu Mac'ten HTTP 200 döndü. GitHub Pages sayfası meta-refresh
  ve JavaScript ile `https://arfhause.com/kuran/privacy.html` adresine yöneliyor.
  Asıl sayfa doğru marka ve üçüncü taraf içerik sunucularının teknik IP erişimini
  açıklıyor. Hesaptaki App Privacy/Data safety, yedek paylaşımı ve listeleme
  alanlarıyla son sahip kontrolü hâlâ gereklidir; otomatik onay verilmedi.

## Kapanmamış kapılar / sahibin gereken eylemleri

1. **Android imzası:** sahip mevcut keystore parolasını unuttuğunu bildirdi.
   Eski anahtar korunur; yeni anahtar oluşturulmadı, parola kırma/deneme yapılmadı.
   Play Console'da uygulama imzalama anahtarı **Kullanımda** ve yükleme anahtarı
   altında **Sıfırlama talep edin** eylemi görüldü. Başlatılmadı. Kayıtlı parola
   kurtarılamazsa yalnız **upload key reset** ayrı onayla değerlendirilir;
   uygulama imzalama anahtarı yükseltme/değiştirme işlemiyle karıştırılmaz.
2. **App Store Connect:** mevcut canlı sürüm ve en son yüklenmiş build okunmalı.
   Ancak ardından iOS pazarlama/build numarası belirlenip yeni IPA üretilir.
   Şimdiki ön kontrol IPA'sı doğrudan yüklenmemelidir.
3. **Cihaz QA:** kullanıcı şu an cihaz bağlayamadığını söyledi. Fiziksel iPhone,
   iPad ve Android telefon/tablet açılış, eski kayıtlarla güncelleme, yedek
   geri yükleme/iptal, erişilebilirlik ve arka plan/kesinti ses testleri açık.
4. **Mağaza beyanları:** gizlilik/yaş/ülke/destek alanları ve dokuz dilde
   görseller/metinler son kez hesap/sahip üzerinde doğrulanmalı.
5. Bu kapılardan sonra onaylı commit'ten yeniden üretim, imza/parmak izi,
   paket numarası ve web dosyası eşitliği tekrar kontrol edilir. TestFlight,
   Play internal testing, üretim yüklemesi ve main birleştirmesi bu tur yapılmaz.

## Yeniden doğrulama

```sh
npm ci --no-audit
npm run test:run
npm run build
node scripts/verify-release-integrity.mjs origin/main
npx cap sync
node scripts/verify-native-web-assets.mjs --ios-app /absolute/Payload/App.app --android-aab /absolute/app-release.aab
```

Tarayıcı senaryoları: üretim önizlemesini localhost:4192'de açın; mevcut Playwright
modülünü `PLAYWRIGHT_MODULE`, yeni/özel kanıt dizinini `QA_OUT_DIR` olarak verip
`node scripts/verify-release-reader.mjs` çalıştırın. Yerel ham günlükler ve
paketler PR'a eklenmez. Kullanıcı kayıtları, eski çalışma ağaçları ve arşivler silinmedi.

## Kontrol edilen resmî koşullar

- [Apple SDK gereksinimleri](https://developer.apple.com/support/upcoming-requirements/):
  Xcode/iOS SDK 26 veya üstü; bu tur Xcode 27 ve iOS SDK 27 kullanıldı.
- [Apple ekran görüntüsü ölçüleri](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/):
  yukarıdaki iPhone/iPad ölçüleri kabul edilen listede; alfa yok.
- [Apple yerelleştirmeleri](https://developer.apple.com/help/app-store-connect/reference/app-information/app-store-localizations/):
  dokuz uygulama dili desteklenen dil listesinde bulunuyor.
- [Play hedef API](https://support.google.com/googleplay/android-developer/answer/11926878?hl=en):
  telefon/tablet güncellemeleri API 36 veya üstü; gerçek merged manifest target 36.
- [Play App Signing ve upload key reset](https://support.google.com/googleplay/android-developer/answer/9842756?hl=en):
  reset, yeni sertifika ve ayrı hesap başvurusu gerektirir; mevcut imza kimliğine
  rastgele yeni anahtar takılmasıyla güncelleme yayımlanamaz.
