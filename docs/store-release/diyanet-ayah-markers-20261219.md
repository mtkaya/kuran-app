# Diyanet Mushaf: ayet numarası işaretçisi

## Kapsam ve davranış

Mevcut Diyanet görsellerinde ses ilerlerken **okunan ayetin numara rozeti** mavi
bir halkayla işaretlenir. Aynı sayfada yeni ayete geçince halka yer değiştirir;
sayfa sınırında mevcut otomatik sayfa takibiyle yeni görsele taşınır.
Bu bir ayet metni/satır/sözcük vurgusu veya mikrofonla kullanıcının okuyuşunu
tanıma özelliği değildir. Ayetin sonunda basılı olan numarası işaretlenir.

Takip kapalıyken, görsel henüz yüklenmemişken veya ses tamponlanırken halka
çizilmez; duraklatılmış hazır ses konumunda kalabilir. Elle sayfa gezintisi
önceki gibi takibi durdurur. Katman dokunmaları yakalamaz; sabit kırmızı
işaret, notlar, yer imleri, ayarlar ve kayıt şemasıyla ilişkisi yoktur.

Koordinatlar **yalnız Diyanet edisyonuna** aittir. Medine'ye uygulanmaz veya
bilinmeyen ayet için interpolasyon yapılmaz; mevcut sayfa takibi değişmez.
Konum verisi paketin içindedir; ayrıca bir koordinat sunucusuna ihtiyaç yoktur.

## Kaynak ve doğrulamanın sınırları

Başka bir Mushaf'ın koordinatları veya yeniden üretilmiş dini metin kullanılmadı.
Kaynak, uygulamadaki değişmeyen `public/mushaf/diyanet-webp/page-002.webp` –
`page-606.webp` görselleridir. Sure/ayet kimlikleri daha önce [resmî Diyanet
okuyucusuyla doğrulanmış sayısal indeksten](diyanet-page-index-20261219.md) gelir.

1. Salt okunur piksel incelemesiyle altın renkli ayet numarası rozetlerinin
   bağlı bileşen sınırları çıkarıldı. Kenar süsleri dışlandı; iki süslü açılış
   sayfasında daraltılmış alan/şekil filtresi kullanıldı.
2. **605 sayfanın tamamında** bileşen sayısı bağımsız sayfa indeksindeki ayet
   sayısına eşit: **6236**. Konumlar yukarıdan aşağıya, aynı satırda sağdan sola
   sıralandı. Her sayfanın ilk/son kimliği, toplam kapsam, benzersizlik, pozitif
   sınırlar ve **1123×1625** kaynak boyutları kontrol edildi.
3. **1–286** arasındaki her numaranın ilk örneği, yalnız özgün görselin numara
   rozeti gösterilerek gözle kontrol edildi. Bu **286 örneğe** karşı ikili rakam
   şekli benzerliği karşılaştırmasında **6109** konum aynı sayıyla eşleşti
   (örneklerin kendileri de bu sayıya dahildir). Alternatif sayı veren veya
   0,8 eşiğinin altında kalan **127 konumun tamamı** ayrıca görsel olarak kontrol
   edildi; kaynak numaralar beklenen kimliklerle eşleşti. Koordinat veya numara
   bu karşılaştırmanın tahmin ettiği alternatifle otomatik düzeltilmedi.
4. Bu, **sayısal konum/yapı doğrulamasıdır**. Şekil benzerliği skoru bir OCR
   doğruluk olasılığı değildir; tüm Arapça metin/meal/tilavet için içeriksel
   doğruluk iddiası yapılmaz. OCR denemesi yeterli sayı üretmediği için kabul
   kanıtı olarak kullanılmadı. Satır veya kelime sınırları çıkarılmadı.

İmaj kümesi, sayısal indeks ve koordinat sayfalarının SHA-256 özetleri; elle
kontrol edilen 127 adres: [doğrulama kaydı](diyanet-ayah-markers-20261219.json).
Çıkarım ve sayı kontrolü `scripts/verify-diyanet-ayah-markers.py`,
`scripts/build-diyanet-ayah-markers.mjs`, `scripts/verify-diyanet-marker-numbers.py`
ile yeniden çalıştırılabilir. Python paketleri yalnız veri geliştirme kontrolü
içindir; uygulamaya/mağaza paketine eklenmez. Kaynak görseller veya metinler
bu araçlarla yazılmaz. `diyanetAyahMarkers.json` yalnız adres ve piksel sınırlarıdır.

## Doğrulamalar

- **56 dosya / 676 test**; TypeScript ve üretim web derlemesi başarılı.
- 6236 adresin tekil kapsamı, her sayfanın başlangıç/bitişi, kaynak boyutları,
  koordinat özeti, desteklenmeyen adres/edisyon, aynı sayfa içinde hareket,
  iki sayfa arası geçiş, tamponlama, hazır görsel koşulu, takip kapatma,
  duraklatma, sabit işaretin değişmemesi ve ortak zoom dönüşümü kontrol edilir.
- WebKit'te gerçek CDN sesiyle tablet/koyu 2:24 → 2:25 ve mobil/açık
  2:25 → 2:26 akışları geçti. Bunlarda test amaçlı ses sonuna sarma kullanıldı.
  İşaretçinin ekran koordinatı ile görsel üzerindeki beklenen nokta farkı
  ilk ölçümlerde **0,01 pikselin altında**; dik/yatay dönüş, yakınlaştırma ve
  sürükleme sonrasında **1 piksel toleransı** içinde kaldı. Sabit örnek kayıt
  aynı kaldı; takip kapatılınca halka kayboldu.
- İki sayfalı görünümde eskiden yalnız zoom durumu değişip görseller ölçeklenmiyordu;
  görseller ve halka artık aynı dönüşümde ölçeklenir. Zoom düğmeleri mevcut
  dokuz dil etiketleriyle ekran okuyucuya adlandırıldı.
- 28 korunan kaynak veri dosyası, özgün font ve 616 görsel değişmedi.

## iPad paketi

**Quran iPad Test 1.0.10 (26)** hazırlandı. Geliştirme imzası ve paket içindeki
**775** web dosyasının güncel dist ile eşliği doğrulandı. Güncelleme öncesi
kişisel kayıtların özel yerel kopyası alındı; uygulama kaldırılmaz.

Cihaz kurulumu ve gerçek işaretçi hareketinin kontrolü aşağıdaki son durum
bölümünde ayrıca kaydedilir. Bu metindeki tarayıcı denemeleri fiziksel iPad
başarısı yerine sunulmaz. PR #24 taslak; main/mağazalar değiştirilmez.

### Son cihaz durumu

Kullanıcı kabloyu bağlayıp kilidi açtı. (26) **aynı test uygulamasının üzerine
kuruldu ve açıldı**; sürüm/build cihazdan okundu. Hem kurulum hem açılış sonrası
`kuran-app-data` ve dil kaydı önceki kopyayla bayt düzeyinde aynı çıktı.

Safari Web Denetçisi üzerinden yalnız test WebView'ındaki mevcut düğmelerle
takip açılıp Bakara 24 seçilerek Dinle başlatıldı. Tıklama kullanıcı hareketi
olarak çalıştırıldı; ses elemanı/zamanı veya store'daki ayet/sayfa doğrudan
yazılmadı. Yaklaşık **56 saniyelik doğal CDN oynatmasında**:

- **2:24:** görsel 5'teki numara rozeti, yaklaşık 2. saniyede hazır ve işaretli;
- **2:25:** yaklaşık 17. saniyede yeni iki görsel 7/6 ve görsel 6'daki rozet;
- **2:26:** yaklaşık 56. saniyede aynı 7/6 görselleri, bu kez 26'nın rozeti.

Üç durumda da gerçek WebView ekranı alındı; sayfa ve aynı sayfa içi işaretçi
hareketi gözlendi. SVG merkezi ile görsel üzerindeki hedef merkez arasındaki
hesaplanan ekran farkı **0,005 pikselden azdı**. Kaynak pikseldeki rozet
sınırlarıyla sayısal hizalama kontrolüdür; ayet metni doğruluğu iddiası değildir.
Bu üç adresin gerçek cihaz testi, diğer 6233 adresin cihazda tek tek dinlendiği
anlamına gelmez. Test sonunda ses Duraklat düğmesiyle durduruldu; halka 26'da kaldı.

Gerçek ses denemeleri sonrasında notlar, yer imleri, sabit işaret, ayarlar ve dil
önceki kopyayla aynı. Yalnız otomatik son konum test sırasında doğal biçimde
değişti; eski konum veya başka bir kayıt zorla geri yazılmadı. Koordinat üretimi
depodaki salt okunur araçlarla tüm 605 sayfada yeniden çalıştırılarak aynı 6236
konumu verdi. İnceleme bağlantısı test sonunda kapatılır.

Üretim uygulaması kaldırılmadı veya güncellenmedi; mağaza paketi yüklenmedi.
PR #29 takip dalında güncellenir; PR #24 aynı commit'te taslak kalır.
