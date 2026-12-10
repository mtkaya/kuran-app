# Gece mavisi modern amblem

Bu paket 10 Aralık 2026'da onaylanan yazısız geometrik amblemi logo ve açılışa uygular. Kur'an metni, meal, transliterasyon ve doğrulanmış ortak meal aralıkları değiştirilmez. Depolama şeması, eski kayıtlar, uygulama kimlikleri ve imzalama ayarları değiştirilmez. PR #24 bu çalışmanın parçası değildir.

## Tasarım / uygulama

- `assets/brand/logo.png`: onaylanan tam boy görselin birebir kopyası. Önceki turda yerleşik görsel üretimiyle oluşturuldu; bu PR'da yeniden üretilmedi, ayet veya hat üretilmedi.
- `assets/brand/web-logo.png`: aynı görselin 448 px sunum kopyası. `public/logo.svg` bu PNG'yi içerir; dış font/ağ isteği olmadan çalışır. Bu, düzenlenebilir vektör çizim değil, raster amblem kapsayıcısıdır.
- Tek `BrandMark` bileşeni: okuma merkezi başlığı, sure listesi başlığı ve açılış.
- Logo/favikonda yeni sürüm sorgusu eski önbellekteki logonun ilk istekte kullanılmasını önler; mevcut veri/ses önbellekleri silinmez.
- Açılış: 1000 ms sabit görüntü + 250 ms kaybolma, ses ve sahte ilerleme göstergesi yok. Azaltılmış hareket tercihinde beklemeden devam eder. Her iki zamanlayıcı ve medya dinleyicisi temizlenir. Başlatılan `onComplete` yalnız bir kez çağrılır.
- Gece mavisi `#0a1728`, buz mavisi `#b9d2e8`. Mevcut açık/koyu okuma temaları değiştirilmez.
- iOS/Android yerel simgeler ve açılış görselleri, PWA simgeleri, Apple touch ikonları ve Electron PNG simgesi aynı kaynaktan türetilir. Eski kullanılmayan görseller silinmedi.

## Yeniden üretim

macOS üzerinde `npm ci && npm run brand:assets`. Mevcut `@capacitor/assets` ve macOS `sips` kullanılır; yeni bağımlılık veya anahtar gerekmez. Türetme yalnız ölçekleme/paketleme yapar, tasarımı değiştirmez.

Üretim önizlemesini başlatın: `npm run build`, sonra `npm run preview -- --host 127.0.0.1 --port 4186 --strictPort`.

Ayrı terminalde, mevcut Playwright kurulumuyla `npm run brand:stores`. İsteğe bağlı `PLAYWRIGHT_MODULE` mevcut modül yolunu, `PREVIEW_URL` yalnız yerel sunucuyu, `OUT_DIR` yeni bir çıktı klasörünü seçer. Betik mevcut çıktı klasörünün üzerine yazmaz. Ham ekranlar gitignore kapsamındaki `screenshots/brand-sources/` altında kalır.

`node scripts/verify-brand-scope.mjs origin/main` içerik dosyalarının byte düzeyinde aynı olduğunu doğrular; rapor `content-integrity.json` içine yazılır.

## Mağaza paketi

`design/store-assets/modern-emblem/{tr,en,de,fr,zh,ar,id,ur,bn}/` dizinlerinin her birinde:

- `iphone.png`: 1179 × 2556 App Store telefon kapağı.
- `ipad.png`: 2732 × 2048 App Store iPad kapağı.
- `play-phone.png`: 1080 × 1920 Google Play telefon kapağı.
- `feature.png`: 1024 × 500 Google Play tanıtım görseli.

Ekranlar üretim web derlemesinden, ilgili dilin mevcut meal verisiyle alınır. Kur'an/meal görselleri AI'a verilmez veya yeniden çizilmez; yalnız alınan ekran görüntüsü tasarıma yerleştirilir. Arapça ve Urduca tanıtım metni RTL, marka adı LTR, uygulama ekranı aynalanmadan korunur. Sentetik okuma konumu kullanılır; gerçek kullanıcı kaydı veya özel bilgi alınmaz.

`manifest.json` kaynak veri/ham görüntü/çıktı SHA-256 özetlerini, gerçek piksel boyutlarını ve ekran alımındaki kaynak hatalarını kaydeder. Tarayıcı ekranları gerçek cihaz testi veya mağaza onayı değildir.

`node scripts/review-brand-stores.mjs` aynı Playwright kurulumu ile dil kapaklarının toplu kontrol görselini üretir; asıl dışa aktarımları değiştirmez.

![9 dilde tanıtım metni kontrolü](../../design/store-assets/modern-emblem/locale-overview.png)

Boyut başvuruları: [Apple ekran görüntüsü şartları](https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/), [Google Play görsel şartları](https://support.google.com/googleplay/android-developer/answer/9866151?hl=en).

## Yayın öncesi kalan kontroller

9 dilin tanıtım çevirileri taslaktır; anadil editörü kontrolü yapılmadı. Yerel iPhone/iPad/Android açılışı ve işletim sisteminin simge maskeleri cihazda doğrulanmadan mağazaya gönderilmemeli. Bu PR mağazaya yükleme veya `main`e birleştirme yapmaz. iPad açılışı için diğer çalışma ağacındaki ayrı UIScene düzeltmesi bu dala taşınmamıştır.
