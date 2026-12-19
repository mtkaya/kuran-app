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
kaldırılmadı.

## Fiziksel takip testi ve (25) tanılama iyileştirmesi

Kullanıcı (24) ile iki sayfanın görünür kaldığını doğruladı: kararma düzeltmesi
cihazda teyit edildi. Ancak ardından Bakara 24 → 25 denemesinde ses ilerlediği
halde sayfaların değişmediğini bildirdi. **Fiziksel otomatik takip testi başarısız
kabul edilir; çözülmüş veya yayın için doğrulanmış sayılmaz.**

Ayırt edici sınır hem Chromium hem WebKit dokunmatik tablet tarayıcısında canlı
CDN kaydıyla yeniden denendi:
ses 2:25'e geçerken açık görseller 4–5'ten 6–7'ye geçti; iki görselin çözümlenmesi
ve görünürlüğü doğrulandı. Sesin sonuna programatik sarma kullanıldı; birim
testindeki doğrudan durum ataması veya fiziksel iPad sonucu yerine sunulmaz.

Kod incelemesinde bağımsız bir kullanılabilirlik açığı doğrulandı: takip düğmesi
açık ve kapalı durumda aynı metni gösteriyor, durum yalnız renk/`aria-pressed`
ile anlaşılıyordu. Manuel sayfa değişimi veya kayıtlı konuma girişte takip kapalı
olabilir; bunun kullanıcıdaki başarısızlığın kökü olduğu **doğrulanmadı**.

(25) bu belirsizliği görünür kılar; takip algoritması veya başlangıç tercihi
sessizce değiştirilmedi:

- Takip düğmesinde 9 dilde açık/kapalı metni; erişilebilir adı ve basılı durumu korunur.
- Mushaf'ta gerçek ses durumundan sure/ayet numarası gösterilir. Oynatma veya
  sayfa çevirme yapmaz; yeni kalıcı kayıt, telemetri veya özel günlük eklemez.
- Her iki tarayıcı motorunda yeni durum etiketleri, 2:24 → 2:25 gerçek ses geçişi,
  yeni iki görselin görünürlüğü ve dik/yatay dönüş kontrolü geçti. Mac WebKit
  otomasyonu fiziksel iPad/WKWebView testi yerine sunulmaz.
- 2:24 → 2:25 yatay kitap sınırı; takip kapalıyken sayfanın sabit kalması ve
  açıkça yeniden etkinleştirilince mevcut ses sayfasına yetişmesi test edildi.
- **55 dosya / 662 test**, TypeScript, web ve iOS geliştirme derlemesi başarılı.
  28 korunan veri dosyası/özgün font main ile, 616 görsel de kayıtlı özetle aynı.
- (25) aynı test uygulamasına kuruldu ve başlatıldı. Cihazdan 1.0.10 (25) okundu;
  imza ve 775 native web dosyasının dist ile eşliği doğrulandı.
- Kurulum ve açılış sonrası iki yerel kayıt, (25) kurulumu öncesiyle bayt düzeyinde
  aynı. (24) öncesine göre notlar/yer imleri/sabit işaret/ayarlar/dil aynı; yalnız
  kullanıcının okuma denemeleri sırasında otomatik konum değişmiş.

Sonraki fiziksel kontrol: ekranda **Takip açık** ve ses konumunda **Bakara · Ayet 25**
görünürken sayfalar değişmiyorsa bu iki durumun aynı ekran görüntüsüyle ayrıştırılması.
Bu aşamada fiziksel takip sorunu açıktı; aşağıdaki cihaz oturumu bu kontrolü
doğrudan tekrarlar. PR #29 taslak, PR #24 taslak ve değişmeden kalır.

## Web Denetçisi izninden sonra gerçek iPad doğrulaması

Kullanıcı Safari Web Denetçisi iznini açtı. Yalnız ayrı test uygulamasının
`capacitor://localhost` WebView'ına yerel USB bağlantısıyla erişildi. İlk canlı
durumda `/surah/2`, takip `true`, ses konumu 2:25, görseller 007/006, her iki
görselde `naturalWidth: 1123` ve hesaplanan `opacity: 1` okundu. WebView ekran
yakalamalarında da iki yeni görselin çizilmiş olduğu gözlendi; yalnız kaydedilmiş
son konuma bakılarak başarı çıkarımı yapılmadı.

**Mevcut 1.0.10 (25) üzerinde iki doğal ses geçişi denendi.** Yeni uygulama
kodu yüklenmedi, `currentTime` ile sarma yapılmadı, yapay `ended` olayı veya
store'a doğrudan ayet/sayfa yazımı kullanılmadı. Görünür sure/ayet seçicisinden
2:24 seçilip Dinle başlatıldı; bu oynatma tıklaması denetçide kullanıcı hareketi
olarak çalıştırıldı. Kayıt doğal sonuna gelince:

- İlk denemede yaklaşık 16,7 saniyede ses konumu 2:25 oldu, görseller 005/004'ten
  007/006'ya değişti; takip açık ve her iki görsel görünürdü.
- İkinci denemede 2:24 oynarken 005/004, 2:25 oynarken 007/006 WebView ekranları
  ayrı ayrı alındı ve incelendi. Deneme yaklaşık 16,5 saniyede geçti. İlk örnekte
  ses hâlâ yüklenirken eski görsellerin kısa süre kalması, oynatma başlamış gibi
  raporlanmadı; başarı için Duraklat düğmesi, hedef konum ve hazır görseller
  birlikte arandı. İkinci deneme bu eşzamanlı koşulları sağladı.
- Test sonunda yalnız Dinle/Duraklat kontrolüyle ses duraklatıldı. Notlar, yer
  imleri, sabit işaret, ayarlar ve dil önceki cihaz kopyasıyla aynı; otomatik son
  konum test sırasında doğal biçimde güncellendi. Hiçbir kayıt geri yazılmadı.
- 55 dosya / 662 test yeniden başarılı. 28 korunan veri dosyası ve özgün font
  main ile aynı; metin veya görsel dosyası değiştirilmedi.

Bu dar kapsamlı cihaz testinde **sayfa takibi çalıştı, önceki kullanıcı bildirimi
tekrarlanmadı**. Bunun her koşulda giderilmiş bir hata veya ek bir düzeltme
olduğu iddia edilmez. Mevcut görsel Mushaf, aynı sayfa içindeki ayeti satır/sözcük
bazında vurgulamaz; bu özellik için doğrulanmış görsel koordinatları yoktur.
Sayfa takibi ile ayet üstü vurgu ayrımı kullanıcıya açıklandı. Arka plan, farklı
edisyonlar ve tüm sayfa sınırları bu iki denemeyle doğrulanmış sayılmaz.

Ham deneme çıktıları ve iki gerçek WebView ekranı yalnız yerel özel test
klasöründe tutulur; cihaz tanımlayıcıları, kullanıcı kayıtları veya anahtarlar
depoya/PR'a eklenmedi. İnceleme bağlantısı test sonunda kapatılır.
PR #29 taslak; PR #24 aynı commit'te taslak. Main veya mağazalar değiştirilmedi.
