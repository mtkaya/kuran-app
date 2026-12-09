# Diyanet → telefon → Huawei WATCH GT/FIT

## Bu PR'ın durumu

Entegrasyon kodudur; üretim bağlantısının doğrulandığı bir sürüm değildir.
**Diyanet hesabıyla canlı veri, Huawei servis onayı, fiziksel GT/FIT ve DevEco/HAP
paketi testleri yapılmadı.** Android debug derlemesi ve yerel testler bunların
yerine geçmez. Saatte SDK çağrıları resmî JS API sözleşmesine göre yazıldı.

İlk sürüm Türkiye ve `Europe/Istanbul` içindir. Başka ülkelere telefonun saat
dilimini uygulamaz. iPhone tarafında yerel Huawei köprüsü bu PR'da yoktur;
tarayıcı, Electron ve iPhone'da eşitleme kapalı ve sebebi görünürdür. Apple Watch,
ezan bildirimi, kapalı uygulamada sürekli senkronizasyon ve mağaza yayını kapsam
dışındadır. Model ailesi adı tek başına uyumluluk garantisi değildir.

## Kodun yaptığı

- Okuma merkezindeki saat simgesi `/prayer-times` ekranını açar. Gece mavisi odak
  kartı, açık/koyu görünüm, mobil/tablet düzeni, resmî kaynaktan il/ilçe listeleri,
  sonraki vakit, günlük liste ve görünür kurulum/hata durumları vardır.
- Sunucu, Diyanet'in email/password giriş ve dönen token sözleşmesini kullanır.
  Token yenileme tek uçuşta yapılır; 401 için en fazla bir yenileme/tekrar vardır.
  Kota ve bozuk yanıtlar başarılı veri olarak saklanmaz; başarısız isteklere
  bekleme uygulanır. Provider'ın hata metni/token'ı telefona veya loga dönmez.
- Sunucu yalnız doğruladığı Türkiye il/ilçe hiyerarşisinden veri alır. 6 vaktin
  tarih/saat biçimi, sırası, boş/çift kayıt ve `Europe/Istanbul` dönüşümü denetlenir.
  Yanlış/veri dışı tarihte geri sayım gösterilmez; vakit uydurulmaz.
- Yer listeleri 7 gün, aylık veriler en fazla 25 gün önbelleklenir; bugün
  kapsanmıyorsa kontrollü yenileme yapılır. Sunucu önbelleği ve uç başına yerel
  kota sayaçları atomik dosya değişimiyle saklanır. İhtiyatlı yerel tavan, kaynak
  başına 31 günde 8 istektir; Diyanet'in gerçek kotası ayrıca geçerlidir.
  Kotaları hesabınızdaki `/api/Quota/My` ile doğrulamadan üretime çıkmayın.
- Android Capacitor köprüsü yalnız kullanıcı izniyle bağlı/P2P destekli cihazları
  sorgular; hedef saat seçilir ve eş uygulamanın yüklü olduğu kontrol edilir.
  Eşitleme öncesi alıcı kaydedilir. SDK'nın `207` gönderim sonucu tek başına
  başarı sayılmaz: aynı paket kimliği ve revizyon için **stored ACK** gerekir.
- Bir mesaj UTF-8 olarak en fazla 1 KB; en fazla 7 TAM gün taşır. Sınır aşılırsa
  yalnız sondaki tam günler çıkarılır. Notlar, ayetler, okuma konumu, Diyanet
  parolası ve token'ları asla bu pakete eklenmez.
- Saat iki ayrı kayıt yuvası kullanır; önce pasif yuvaya yazar, geri okuyup
  doğrular, sonra onay verir. Yarım/başarısız yazma eski geçerli yuvayı silmez.
  Yerel checksum yalnız bozulma tespiti içindir; kimlik doğrulamanın yerine
  geçmez. Kimlik doğrulama Wear Engine eş paket/imza ayarıyla yapılır.
- Yinelenen aynı paket idempotenttir; eski/çakışan revizyon reddedilir. Ekran
  kapanınca alıcı ve saniyelik sayaç temizlenir. Aktarım zaman aşımı belirsiz
  olarak gösterilir; aynı paketi elle yeniden göndermek güvenlidir.
- Otomatik aktarım yalnız telefon uygulaması açıkken, izin verilmiş/seçilmiş
  cihaz varken ve saat uygulaması erişilebilirken denenir. Başarısız aktarım
  saniyelik sayaçla sonsuz tekrar edilmez. Gece yarısı açık ekranda yeni gün
  verisi istenir. Saat uygulamasını eşitlemeden önce açın.

## Sunucu kurulumu (Node 20.19+)

1. `server/.env.example` dosyasını `server/.env` olarak kopyalayın. Diyanet'in
   verdiği hesabı **yalnız bu sunucu ortamına** tanımlayın. Parolaları Codex'e,
   GitHub'a, `VITE_*` değişkenlerine veya Android kaynaklarına koymayın.
2. `node --env-file=server/.env server/prayer-api.mjs` ile çalıştırın. Varsayılan
   `127.0.0.1:8787`'dir; dış ağa doğrudan bağlanmaz. Kimlik bilgisi yoksa erişim
   denemeden `503 {"error":"configuration-required"}` döner.
3. İstemci `.env.example` dosyasını `.env.local` olarak kopyalayın. Üretimde
   `VITE_PRAYER_API_BASE_URL=https://kendi-servisiniz.example/api/prayer` kullanın.
   `http://localhost` yalnız Vite geliştirme modunda kabul edilir.
4. `npm run dev` ile ekranı açın. CORS'a gerçek web/Capacitor origin'lerini ekleyin.
   CORS bir kimlik doğrulama sistemi değildir; bu uçlar yalnız kamuya açık vakit
   verisi sunar. TLS, abuse koruması, erişim/log politikası ve ters proxy hız
   sınırı işletmeci tarafından yapılandırılmalıdır.
   Aynı makinedeki ters proxy `X-Real-IP` başlığını dış istemciden geleni silip
   gerçek istemci IP'siyle **yeniden yazıyorsa** `PRAYER_TRUST_PROXY=1` kullanın.
   Yalnız loopback proxy'ye güvenilir; `X-Forwarded-For` kullanılmaz. Aksi halde
   hız sınırı soket IP'sine uygulanır ve proxy arkasındaki kullanıcılar aynı
   kotayı paylaşır. Başlığı yeniden yazmadan güven bayrağını açmayın.
5. Bu sürüm tek sunucu süreci/tek yazıcı için tasarlanmıştır. Çoklu süreç/replica
   kullanmayın; önce paylaşılan atomik önbellek/kota kilidi ekleyin. JSON önbelleği
   bozuksa servis bunu sessizce silmez; operatör onarımı için başlatmayı durdurur.

Uçlar: `GET /api/prayer/states`, `GET /api/prayer/cities?stateId=…`,
`GET /api/prayer/month?stateId=…&cityId=…`. Bu sunucu genel HTTP proxy'si değildir;
Diyanet adresi sabittir ve keyfi URL/oturum açma uçları dışarı açılmaz.

## Android / Huawei ayarları

Huawei Developers'da Android üretim paketi **com.arfhause.holyquran.indexed** için
App ID, telefon sertifikası kaydı ve Wear Engine DEVICE_MANAGER/P2P erişimi
gereklidir. iOS paket kimliğini veya mevcut imzalama ayarlarını değiştirmeyin.

Telefon → Lite Wearable parmak izi, Android SHA-256 özeti DEĞİLDİR.
Huawei'nin formatı `saatBundleName_base64(raw public key)` biçimindedir.
Saatin **açık** P-256 imzalama sertifikasından yardımcı komutla üretilebilir:

```sh
node scripts/huawei-watch-fingerprint.mjs /yerel/yol/watch-public.cer
```

Çıktıyı yerel Gradle özelliklerinde kullanın (ikisi de açık yapılandırmadır):

```properties
HUAWEI_APP_ID=Huawei_tarafindan_verilen_sayisal_App_ID
HUAWEI_WATCH_FINGERPRINT=com.arfhause.quran.prayerwatch_BASE64_ACIK_ANAHTAR
```

Gerçek değerler şablondaki açıklamalarla değiştirilmeli; build boş değerlerle
de derlenir fakat bağlantı açılmaz. Yanlış/düzmece değerle başarılı cihaz
bağlantısı gösterilmez. Ayrı bir debug sertifikası da Huawei'de kayıtlı olmalıdır.

Saat → Android tarafı ise telefonun **SHA-256 sertifika özeti** ile eşleştirilir:

```sh
HUAWEI_PHONE_SHA256=TELEFONUN_ACIK_64_HEX_OZETI npm run huawei:prepare
```

Bu komut resmî Lite Wearable SDK 5.0.2.306 arşivini indirir; Huawei'nin yayımladığı
SHA-256 ile doğrular. SDK dağıtıma/depolamaya eklenmez; `wearengine.js`, `peer.js`
ve `config.json` yerelde üretilir ve gitignore kapsamındadır. Bu ortamda resmî
CDN **HTTP 200, 0 byte** döndürdü; kontrol kasıtlı olarak başarısız oldu. Doğrulama
devre dışı bırakılmadı. Aynı resmî arşivi Huawei Developers üzerinden edinirseniz:

```sh
HUAWEI_LITE_SDK_ZIP=/yerel/yol/resmi-sdk.zip HUAWEI_PHONE_SHA256=TELEFONUN_ACIK_64_HEX_OZETI npm run huawei:prepare
```

DevEco Studio'da API 10 `[Lite] Empty Ability` / Lite Wearable projesi oluşturup
`wearables/huawei/entry/src/main` kaynak modülünü içine aktarın. Bu depo henüz
IDE'nin ürettiği, imzalanmış/yüklenebilir bir HAP veya doğrulanmış tam DevEco
build projesi içermez. Yuvarlak/dikdörtgen düzen `@system.device.screenShape`
ile seçilir; gerçek GT/FIT modellerinde metin/dokunma alanları doğrulanmalıdır.

## Doğrulama ve yayın kapıları

Yerel testler: `npm ci`, `npm run build`, `npm run test:run`,
`cd android && ./gradlew :app:assembleDebug :app:testDebugUnitTest`.
Android için Android Studio JBR 21 ve Android SDK 36 kullanıldı.

Testler sentetik saat değerleri ve sahte upstream/cihaz yanıtları kullanır;
bunlar gerçek namaz vakti veya Diyanet içerik doğruluğu iddiası değildir.
Paket sınırı, gün değişimi, eski/bozuk veri, kota/auth, eşzamanlı token yenileme,
yanlış şehir/ACK, yarım kayıt, tekrar, yarış ve saklama hataları kapsanır.
Mevcut Kur'an/mealler/transliterasyon JSON'ları ve okuma kayıt şeması değişmez.
Namaz tercihi/önbelleği ayrı `quran-prayer-center-v1` anahtarındadır; mevcut okuma
yedeği kapsamına eklenmemiştir.

Üretim öncesinde tamamlanması gerekenler: Diyanet hesabı ve gerçek yanıt şeması,
hizmet HTTPS/origin/kota/önbellek işletimi, Huawei izin ve iki yönlü imza eşleşmesi,
resmî SDK temini, DevEco paketleme/imzalama, fiziksel yuvarlak GT ve dikdörtgen FIT
üzerinde yeniden bağlanma/uyku/arka plan/pil testi. Haricî yayımlanan gizlilik
politikası ve mağaza veri beyanları bu yeni isteğe bağlı veri akışını yansıtmalı;
bu PR bunları dış sistemlerde yayımlamaz.

## Resmî kaynaklar

- [Diyanet API ve kota koşulları](https://awqatsalah.diyanet.gov.tr/)
- [Diyanet örnek model ve giriş sözleşmesi](https://github.com/DinIsleriYuksekKurulu/AwqatSalah)
- [Huawei Android SDK / mesajlaşma](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/phone-send-message-0000001051059209/)
- [Huawei Lite Wearable JS sözleşmesi](https://developer.huawei.com/consumer/en/doc/connectivity-References/point-to-point-message-0000001052164296/)
- [Lite Wearable açık anahtar parmak izi](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/signature-0000001053969657)
- [Resmî saat SDK'sı ve SHA-256](https://developer.huawei.com/consumer/en/doc/connectivity-Library/litewearable-sdk-cn-0000001705004353)
