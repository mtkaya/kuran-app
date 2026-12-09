# Dijital Mushaf: sade ayet düzeni

Okuyucu değişikliği yalnız `digital` modunu yeniler. Ek kullanıcı isteğiyle
ortak açılış/tanıtım deneyimi de yenilendi. Görsel Mushaf, normal okuyucu,
korpuslar, font dosyaları ve kişisel veri şeması değiştirilmez.

## Görünüm ve etkileşim

- Kart yerine ferah ayet blokları, ince ayraçlar ve ayet sonu numara madalyonu.
  Başlık, sayfa seçici, ayarlar ve açık/koyu görünüm; altta tek beş eylemli çubuk.
- Mobil/dikey tablette ayete dokunmak ses başlatmaz; o ayetin mealini açar.
  Yatay ve en az 1024 px geniş tablette meal, seçili ayetle hizalanan yan
  panelde gösterilir. Yön değişiminde seçili ayet ve meal hedefi korunur.
- Dinle, seçili ayetin özgün global/sure içi indekslerini kullanır. Manuel
  sayfa değişimi ses takibini durdurur; takip açıkken yalnız çalan ses sayfayı
  ilerletir. Hız, tekrar, durdurma ve takip ayarları Diğer menüsündedir.
- Otomatik `lastRead` ile sabit `readingMarker` ayrıdır. Not, işaret ve ezber
  hedefi seçili özgün ayettir; ortak meal grubunun ilk ayetine zorlanmaz.
  Mevcut not düzenlenir, ikinci bir kopyası eklenmez. Kaydetme başarısızsa
  mevcut yeniden kaydet uyarısı korunur; başarı mesajı üretilmez.
- Yakınlaştırma (menü/iki parmak), kullanıcı font ve yazı boyutu ayarları
  korunur. Sayfa geçişi tek kompakt çubuk, sayfa seçici veya belirgin yatay
  kaydırmayla yapılır. Dikey kaydırma/pinch sayfa çevirmez; hareket sonrasındaki
  sentetik tıklama ayet/meal seçimine dönüşmez. Eski tam boy yan tıklama
  bölgeleri okumayı örtmez.

## Metin bütünlüğü ve ortak meal

Dijital ayetler `useQuranData` aracılığıyla mevcut `src/data/ar.json` ve
seçili dil korpusundan gelir. Bu mod artık üçüncü taraf kelime/satır API'sinden
ayrı bir metin istemez. Metin `span.textContent` karşılığı React metin düğümü
olarak gösterilir; bölme, yazım/noktalama/Unicode normalizasyonu veya HTML
yorumlama yoktur. Numara madalyonu metinden ayrı bir sunum öğesidir.

`digitalPagePassages`, mevcut `buildReadingPassages` ve
`sharedTranslationRanges.json` listesini kullanır. Benzer/eşit metin tek
başına gruplama sebebi değildir. Türkçe dışındaki diller ve doğrulanmamış
tekrarlar bağımsız kalır. Arapça ayetler birleştirilmez veya atlanmaz.

Aralık sayfa sınırında bölünüyorsa önce tam sure üzerinde doğrulanmış grup
oluşturulur, sonra yalnız sayfada görünen Arapça ayetler seçilir. Meal tam
aralık etiketiyle o sayfada bir kez görünür; diğer sayfaya geçmek o sayfanın
bağlamını gizlemez. Örneğin iki sayfaya yayılan ortak meal, her sayfada birer
kez tam referansıyla erişilebilirdir. Global bir "bir daha gösterme" durumu yoktur.
Ekran genişliği değişince inline meal ve yan panel eşzamanlı oluşturulmaz.

## Doğrulama

```bash
npm ci --no-audit
npm run test:run
npm run build
git diff --check
git diff --exit-code origin/main -- src/data public/data public/fonts
```

Başlangıç main: `1c3b496` (PR #21 sonrası), 34 dosya / 336 test.
Paket: 37 dosya / 411 test. Mevcut 15 veri JSON'u main ile SHA-256/bayt
düzeyinde aynı; 114 sure, 6236 ayet ve Bakara'nın 286 kaydı korunuyor.

Regresyonlar tüm 37 doğrulanmış aralık/sayfa kesişimini, 604 sayfanın
Arapça ayet sırasını ve nesne kimliğini, ayrı seçim/ses/not/işaret hedeflerini,
1/604 sınırlarını, kayıtlı konumu, ses takibi duraklatma/devamını, sayfa formu
doğrulamasını, yükleme hatası/yeniden denemeyi, açık/koyu tema ve yön değişimini
kapsar. Yeni menü anahtarları dokuz dilde denetlenir.

Üretim tarayıcısında mobil/tablet açık-koyu görünüm, yön değişiminde tek meal,
320 px / 48 px Arapça / 28 px meal, Urduca RTL ve ısınmış PWA önbelleğinden
çevrimdışı yeniden yükleme kontrol edildi. Çevrimdışında 11 özgün sayfa ayeti,
paketli Amiri Quran ve tek beş eylemli çubuk korundu. Kota hatası enjeksiyonunda
uyarı kaldı; çubuk görünür kaldı, yeniden kaydetmeyle not 46. ayete yazıldı.
Sayfa ilerlerken sabit işaretin ayet/sayfa/tarih alanları değişmedi.

## Açılış ve ilk kullanım

Yoğun desen/parlama/zıplama animasyonları sade kitap simgesi ve gece mavisi/açık
eşleştirmesiyle değişti. Marka ve yükleme metni mevcut dil dosyasından gelir.
Minimum giriş 900 ms, çıkış 180 ms'dir; azaltılmış hareket tercihi çıkış
animasyonunu kaldırır. İki zamanlayıcı da unmount/StrictMode'da temizlenir.

Tanıtım mevcut okuma merkezi, sabit işaret ve dosyaya yedeği anlatır.
`hasSeenTutorial` değişmedi; tamamlamış kullanıcı tekrar zorlanmaz.
Escape/native Back ve erişilebilir ortak dialog kullanılır. 11 regresyon testi
ve mobil koyu/tablet açık tarayıcı görüntüleriyle kontrol edildi. İşletim
sisteminin Capacitor öncesi statik açılış görselleri değiştirilmedi.

Saat kapsamı, son kullanıcı kararıyla Kur'an okuyucu değil namaz vakti
eşlikçisidir: ana uygulama seçili şehir/ilçe, doğrulanmış günlük vakitler,
saat dilimi ve güncellik bilgisini saate gönderir. Saat sonraki vakit/kalan süre
ve eşitleme durumunu sunar. Vakit verisi yoksa ya da geçerliliği bitmişse saat
üretmez, geri sayım/bildirim başlatmaz. Bu henüz tasarım sözleşmesidir.

Bu depoda namaz vakti sağlayıcısı/sunucu bağlantısı veya yerel saat projesi
yoktur. Native SDK, çalışan eşitleme, bildirim izinleri veya mağaza hedefi bu
PR'a eklenmez; kaynak erişimi, tam cihaz/model ve native köprüler ayrı pakettir.

Fiziksel Android/iOS/tablet,
ekran okuyucu cihazı ve arka plan ses testi bu web paketi için yapılmadı;
mağaza yayını/native arşiv alınmadı. Font düzeltmesi PR #22 bağımsızdır.
