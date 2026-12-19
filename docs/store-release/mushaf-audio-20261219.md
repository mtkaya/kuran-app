# Görsel Mushaf ses kontrolü — 19 Aralık 2026

> Güncel takip: [doğrulanmış Diyanet sayfa indeksi](diyanet-page-index-20261219.md)
> ve iPad (23) paketi bu rapordaki geçici Diyanet takip kısıtının yerini alır.
> Aşağıdaki metin (21) paketinin tarihsel kontrolüdür.

Dal: `codex/intro-i18n-android-internal` (PR #29). PR #24 taslak bırakıldı;
main'e birleştirme veya mağazaya yükleme yapılmadı.

## Değişiklik

- Görsel Mushaf'a bağımsız **Dinle / Duraklat** ve **Sure / ayet seç** eklendi.
- Takip kontrolündeki oynat simgesi, takip simgesiyle değiştirildi. Takibi
  açıp kapatmak sesi başlatmaz veya durdurmaz; Dinle de takibi kendiliğinden açmaz.
- Medine görüntülerinde başlangıç ve takip için yerel korpusun ayet/sayfa
  indeksleri kullanılır; yaklaşık sure-içi sayfa interpolasyonu kullanılmaz.
  Görünen sayfadaki duraklatılmış ses devam ettirilir; başka sayfadaki ses
  yerine görünen sayfanın başlangıcı açılır. Yatay çift sayfa görünümü sağdan başlar.
- Yerel Diyanet görüntülerinde otomatik sayfa eşlemesi **doğrulanmış değildir**.
  `public/mushaf/diyanet-webp/page-001.webp` ön sayfadır; `page-004.webp`
  basılı 2 numarasını, `page-606.webp` basılı 604 numarasını taşır.
  Dosya sırası ile korpus sayfa alanının doğrudan aynı sayı kabul edilmesi
  güvenli değildir. `getPageFirstAyah` da tahmini interpolasyon kullanır.
- Bu nedenle Diyanet'te **sure/ayet kullanıcıya açıkça seçtirilir**; seçilen
  ayetin mevcut ses kaydı oynatılır. Otomatik sayfa takibi ayrı, görünür fakat
  devre dışıdır; nedeni 9 dilde gösterilir. Sayfa eşlemesini doğrulayan bir
  veri seti olmadan bu kısıt kaldırılmamalıdır. Bu rapor içerik doğruluğu
  iddiası veya metin düzeltmesi içermez.
- Sure/ayet seçimini iptal etmek sesi başlatmaz; sayfa/koordinat işaretleri
  yeniden yorumlanmaz veya taşınmaz. Kayıt şeması/migrasyonu değiştirilmedi.

## Doğrulama

- **52 test dosyası / 623 test** başarılı; TypeScript ve üretim web derlemesi başarılı.
- **12** tarayıcı yerleşim/seçim senaryosu: Türkçe 320/393/820/1180 genişlikleri
  ve diğer 8 dilde mobil görünüm. Oynatma, ayrı takip kontrolü, devre dışı takip
  açıklaması ve sure/ayet seçimi görülebilir; yatay taşma yok.
- Gerçek CDN ile tarayıcıda açıkça seçilen `002006.mp3` oynadı, medya zamanı
  ilerledi ve Duraklat tüm etkin sesi durdurdu. Bu, iPad hoparlöründen ses
  duyulduğunu doğrulamaz; iPad'deki duyulabilirlik kullanıcı teyidi bekliyor.
- Veri bütünlüğü kontrolü: 28 veri dosyası ve özgün Amiri fontu main ile bayt
  düzeyinde aynı; 114 sure / 6236 ayet yalnız yapısal kontrol. Ayet, meal,
  okunuş ve Mushaf görsel dosyaları değiştirilmedi.

## iPad

- Aynı `Quran iPad Test` kimliğiyle **1.0.10 (21)** yüklendi; uygulama
  kaldırılmadı ve üretim uygulamasına dokunulmadı. Ara (20) yerine (21) son pakettir.
- Geliştirme imzası ve paket kimliği doğrulandı; paket içindeki **775 web dosyası**
  güncel dist ile aynı. Uygulama başlatıldı ve sonraki süreç kontrolünde çalışıyordu.
- Güncelleme öncesi WebKit verisi yalnız özel yerel klasöre kopyalandı.
  Kurulumdan sonra ve açılıştan sonra `kuran-app-data` ile `quran-app-language`
  önceki kopyayla **bayt düzeyinde aynı**. Hiçbir kayıt geri yazılmadı.
- Özel anahtar, parola, cihaz kimliği, not içeriği veya ham kayıt yedeği Git'e eklenmedi.

Önceden hazırlanmış Android AAB ve App Store'a gönderilmiş build (16), bu
takip değişikliğini içermez; bu tur yalnız iPad test kopyası güncellendi.
