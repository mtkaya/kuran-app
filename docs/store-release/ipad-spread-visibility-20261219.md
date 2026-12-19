# iPad: Dinle sonrası iki sayfalı Mushaf görünürlüğü

PR #29 takip düzeltmesi. PR #24 taslak bırakılır; main'e birleştirme ve
mağazaya gönderim yapılmaz.

## Cihazda gözlenen durum

Kullanıcı iPad'in kilidini açtıktan sonra `Quran iPad Test` **1.0.10 (23)**
başlatıldı; sonraki süreç kontrolünde aynı süreç çalışıyordu. Güncelleme öncesi
kopyayla açılış sonrası `kuran-app-data` ve `quran-app-language` karşılaştırması
**bayt düzeyinde aynı** çıktı. Kayıt içeriği yazdırılmadı veya geri yazılmadı.

Kullanıcı Dinle'ye basınca sayfanın kaybolduğunu, düğmelerin/sesin devam
ettiğini bildirdi. Bu bildirimden sonraki süreç kontrolünde de uygulama
çalışıyordu; bu olay için native uygulamanın kapandığına dair kanıt yoktur.

## Tekrarlanarak doğrulanan hata

Önceki `8c975ce` sürümünde `MushafImageView`, her `currentPage` değişiminde
tek bir `isLoading` değerini `true` yapıyor; hem sağ hem sol görseli
`opacity: 0` ile gizliyordu. Yalnız sağ görselin yüklenmesi bu değeri kapatıyordu.

Yatay görünümde 4–5 dosyaları birlikte açıkken ses imleci 5 → 4 veya
4 → 5 değişebilir. Görsellerin URL'leri değişmediğinden tarayıcı yeniden
`load` olayı üretmez; yüklenmiş iki görsel gizli kalır. Kullanıcı arayüzü ve
ses çalışmaya devam eder. İki regresyon testi düzeltmeden **önce** gerçek
`opacity: 0` sonucu nedeniyle başarısız oldu; düzeltmeden sonra geçti.

## Düzeltme

- Yükleme/hata durumu artık görsel URL'si ve yeniden deneme kimliğine bağlıdır;
  sesin aynı açık kitap içindeki konum değiştirmesi görselleri gizlemez.
- Her sayfanın hazır olma durumu ayrıdır; diğer sayfa yüklenirken hazır sayfa görünür.
- Önbellekten çözümlenmiş görsel, yeni `load` olayına bağımlı olmadan tanınır.
- Yeniden deneme yeni görsel elemanları oluşturur; eski isteklerin geç olayları
  yeni denemeyi hazır sayamaz. Sayfa değişimi yalnız yakınlaştırmayı sıfırlar.
- Ayet/meal/okunuş, Diyanet sayfa indeksi, özgün görseller, kalıcı kayıt
  şeması ve kayıt yazma kodu değiştirilmedi.

## Kontroller

- **54 dosya / 651 test**, TypeScript ve üretim web derlemesi başarılı.
- Beş yeni regresyon: Dinle ile aynı görünümün sağ sayfasına geçiş;
  sesle aynı görünümün diğer sayfasına geçiş; bağımsız görsel yüklenmesi;
  hata/yeniden deneme/geç olay; dik–yatay önbellekli sayfa geçişi.
- Tarayıcıda **4** akış: canlı CDN ile 5 → 4 ses başlangıcı, canlı 2:16 → 2:17
  geçişinde iki görselin görünür kalması, döndürme, sol görselde yapay 503
  hatasından gerçek ikinci istekle kurtarma. Hem `naturalWidth` hem hesaplanan
  `opacity` kontrol edildi; yalnız DOM'da resim varlığı başarı sayılmadı.
- 28 kaynak veri dosyası ve özgün Amiri fontu main ile aynı. 616 özgün
  Mushaf görselinin değişmezlik özeti de regresyon testinde geçti.

## Yeni iPad paketi ve cihaz kontrolü

**1.0.10 (24)** test paketi hazır. Geliştirme imzası, mevcut test uygulaması
kimliği ve **775** paketlenmiş web dosyasının güncel dist ile eşliği doğrulandı.

Kablosuz denemelerde bağlantı kesildi/zaman aşımına uğradı; bu denemeler
başarılı kurulum sayılmadı. Kullanıcı kabloyla bağladıktan sonra yeni WebKit
kopyası alındı; **(24) aynı test uygulamasının üzerine kuruldu ve başlatıldı**.
Sürüm/build cihazdan okundu; sonraki süreç kontrolünde uygulama çalışıyordu.

Hem kurulumdan hem açılıştan sonra iki korunan yerel kayıt, kablolu kurulum
öncesi kopyayla **bayt düzeyinde aynı**. Önceki indeks güncellemesi öncesindeki
kopyayla da notlar, yer imleri, sabit işaret, ayarlar ve dil aynı; yalnız
ses/okuma denemeleri sırasında otomatik konum değişmiş. Otomatik konum sabit
işaretten ayrıdır; geri alma veya eski konumu zorla yazma yapılmadı.

Eski kayıt kopyaları ve başarısız aktarım klasörleri korunuyor; uygulama
kaldırılmadı. Fiziksel iPad ekranında (24) ile Dinle/takip görünürlüğü için
kullanıcı teyidi bekleniyor; tarayıcı sonuçları cihaz teyidi yerine sunulmaz.
