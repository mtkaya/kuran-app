# Scheherazade New: dijital okuma doğrulaması

Taban: `2390c154b661b65e25c946309d59e786d47ff512` (`origin/main`).
Dal: `codex/scheherazade-digital-reader`. Kontrol tarihi: 11 Aralık 2026.

## Kapsam ve geri uyumluluk

- Ayet akışı (`NormalReader`), sayfalı dijital Mushaf ve onun meal panelindeki Arapça metin yerel Scheherazade New Regular 4.500 kullanır.
- Eski varsayılan Amiri Quran yerine yeni dijital varsayılan uygulanır. Eski özel font seçimleri korunur. İsteğe bağlı `digitalArabicFont` alanı, kullanıcının Amiri dahil açıkça seçtiği dijital fontu saklar; eski genel `arabicFont` değiştirilmez.
- Ayarlar paneli gerçekten kullanılan fontu seçili gösterir. Resim tabanlı Mushaf ve dışa aktarılan ayet kartı tipografisi değiştirilmez.
- Depolama/yedek şema sürümleri değiştirilmez. Yeni alanı içermeyen mevcut yedekler kabul edilir; bozuk açık font alanı reddedilir. Eski yedekten hidrasyon, önceki bellek içi dijital font tercihini temizler.
- Arapça font boyutu, satır aralığı, meal fontu ve tema renkleri değiştirilmez. Mevcut ortak meal gruplama kodu korunur.

## Font kaynağı ve çevrimdışı davranış

Resmî SIL sürümü ve OFL 1.1 lisansı: [font envanteri](../public/fonts/README.md).
WOFF2 dosyası değiştirilmeden paketlendi: 124.783 bayt, SHA-256
`fd12c322cd8a0033d5c30b0a9fc0432e1d51288cd065f3f04a85a7974f1de3b7`.

Scheherazade New için CDN tanımı kaldırıldı. Yerel font ve Amiri yedeği service worker kurulumunda önbelleğe alınır ve aynı statik önbellekten sunulur. Yalnız bilinen, aynı kökenli font dosyaları için `ignoreVary` kullanılır: statik sunucunun `Vary: Origin` başlığı, ön yükleme ile CSS font isteğinin farklı başlıkları yüzünden çevrimdışı eşleşmeyi engelleyemez. Önbellek erişimi/kota hatası, başarılı çevrimiçi font yanıtını kaybettirmez. Ağ da yoksa açık 503 yanıtı ve CSS Amiri yedeği kullanılır.

Font geç yüklendiğinde ayet akışındaki giriş konumu tekrar hizalanır. Kullanıcının elle kaydırması, başka ayete geçmesi veya bileşenin kapanması bu geç hizalamayla geri alınmaz.

## Çalıştırılan kontroller

```sh
npm ci --no-audit --no-fund
npm run build
npm run test:run
git diff --check
git diff --exit-code origin/main -- src/data public/data
```

- Üretim derlemesi başarılı; 39 test dosyası / 398 test geçti.
- Regresyonlar: dijital varsayılan ve eski özel tercihler; Amiri'ye açıkça geri dönme; doğru seçili font; font yükleme gecikmesi/hatası ve temizliği; özgün Bakara 45–46 metinleri; ortak mealin ayet akışında tek kez gösterilmesi; eski kayıt ve yedek uyumluluğu; bozuk tercih reddi; font dosyası/lisans bütünlüğü; SW ön yükleme, kapsam yolu, çevrimdışı yanıt, HTTP hatası, önbellek erişim/kota hataları.
- Chrome üretim önizlemesinde 10 senaryo: iki metin okuma modu × mobil (393×852) / tablet (1024×768) × açık/koyu tema; 1.200 ms gecikmeli fontta 46. ayetin korunması; uygulama kabuğu çevrimiçi önbelleğe alındıktan sonra çevrimdışı yeniden açılış.
- Harici font/API istekleri görsel matrisinde engellendi; dijital Mushaf yerel veri yedeğiyle denendi. Her senaryoda paketli font yüklendi, hedef Arapça DOM metinleri kaynakla birebir eşleşti ve yatay sayfa taşması görülmedi. Ayet akışındaki meal DOM metni de kaynakla eşleşti ve ortak meal tek kez kaldı.
- Koyu tablet görüntüsü onaylanan TTF önizlemesiyle aynı PNG SHA-256 değerine sahip: `666d57232f939b5861cf21fc88031abdffcc8acb8547318c523a660d3d465a5d`.
- Resmî aynı sürüm TTF karakter haritasında, mevcut 114 sure / 6.236 ayetin kullandığı 69 boşluk dışı Unicode kod noktasının tamamı bulundu. Bu, bütün ayetlerin her cihazda görsel olarak doğrulandığı anlamına gelmez.
- `src/data` ve `public/data` altındaki takip edilen 28 dosya main ile aynı. Ayet, meal, transliterasyon veya Bakara kaydı değiştirilmedi. Tema CSS'i ve ortak meal gruplama kodu da aynı kaldı.

Build/test çıktısındaki mevcut büyük veri chunk'ı, eski Browserslist verisi ve test araçlarının esbuild/oxc uyarıları bu paketin kapsamı dışında tutuldu; paket/lockfile değiştirilmedi.

## Yapılmayanlar

Gerçek Android/iPhone/iPad WebView veya cihaz testi, canlı Mushaf API metniyle görsel sertifikasyon ve tüm 6.236 ayetin görsel incelemesi yapılmadı. İçeriksel/dinî doğruluk iddiası yoktur. Mağazaya yükleme veya main'e birleştirme yapılmadı; PR #24 değiştirilmedi ve taslak tutuldu.
