# Diyanet → iPhone → Huawei WATCH FIT 4

## Bu PR'ın durumu

Entegrasyon kodudur; üretim bağlantısının doğrulandığı bir sürüm değildir.
**Diyanet hesabıyla canlı veri, Huawei iOS servis onayı, fiziksel iPhone/FIT 4 ve
DevEco/HAP paketi testleri yapılmadı. İmzalı/yüklenebilir saat paketi ÜRETİLMEDİ.**
Projeye ait Huawei imzalama anahtarı/profili ve DevEco araçları bu ortamda yok.
Apple imzalama kimlikleri Huawei saat paketini imzalayamaz. Saatte SDK çağrıları
resmî JS API sözleşmesine göre yazıldı; kaynak modülü tam bir DevEco projesi değildir.

İlk sürüm Türkiye ve `Europe/Istanbul` içindir. Başka ülkelere telefonun saat
dilimini uygulamaz. Bu PR artık iOS yerel Huawei köprüsünü içerir; eksik Huawei
yapılandırması halinde bağlantı kapalı ve sebebi görünürdür. Tarayıcı, Electron
ve Android üzerinden eşitleme bu paketin kapsamı dışındadır. Android uygulaması
korundu; sadece bu PR'a özel Android Huawei köprüsü kaldırıldı (önceki kod
`bb22691` commit'inden geri alınabilir). Apple Watch,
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
- iOS Capacitor köprüsü kullanıcıyı Huawei Health izin ekranına yönlendirir;
  yalnız SDK'nın desteklediği cihazlar listelenir ve kullanıcı hedefi seçer.
  Opaque oturum kimliği JS'ye iletilir, cihaz UUID'si iletilmez. `connect` sonrası
  mevcut bağlı cihaz yeniden doğrulanır; `ping` hedef saat uygulamasının çalıştığını
  doğrulamazsa gönderim başlamaz. Eşitleme öncesi alıcı kaydedilir. SDK'nın `207` gönderim sonucu tek başına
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
   GitHub'a, `VITE_*` değişkenlerine veya telefon kaynaklarına koymayın.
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

## iPhone / Huawei iOS ayarları

Üretim iOS bundle kimliği **com.arfhause.kuran.multilang** korunur; Android'in
bundle kimliği ile değiştirilmez. Huawei Developers'da bu iOS uygulaması için
HUAWEI ID ve Wear Engine DEVICE_MANAGER/P2P onayı gerekir. Başvuru callback'i:
`quranwearengine://healthkit/comeback`. AppDelegate/SceneDelegate bu tam
scheme/host/path'e gelen URL'yi yalnız devam eden bir yetkilendirme varsa Huawei
SDK'ya iletir; süresi geçmiş/cold-start auth callback'i de JS'ye sızmadan tüketilir.
Diğer deeplink'ler Capacitor'a kalır. SDK yetkilendirme sonucunu kendisi doğrular.
Yeni SDK'yla iOS 27 açılışında zorunlu olan tek pencere `UIScene` yaşam döngüsü
eklendi; mevcut Main storyboard ve bridge korunur, URL/universal-link yönlendirmesi
hem sıcak hem soğuk scene açılışında mevcut Capacitor proxy'sine aktarılır.

```sh
npm ci
npm run huawei:ios:prepare
npm run build
npx cap sync ios
```

Hazırlama komutu resmî **iOS SDK 1.0.0.305** arşivini, yayımlanan
`5f3da9870877a8db970728a8a22b70f08d54d5b583fa01a933b1f576775732f1`
SHA-256 özetiyle doğrular; `ios/Vendor/WearEngineSDK.xcframework` yerelde oluşur.
SDK ve framework Git'e eklenmez. Resmî arşiv önceden indirilmişse
`HUAWEI_IOS_SDK_ZIP=/yerel/yol/resmi-ios-sdk.zip npm run huawei:ios:prepare`
aynı hash kontrolünü uygular. Xcode projesi bu statik XCFramework'ü link eder;
ayrıca embed edilmez. Framework yoksa önce hazırlama komutunu çalıştırın.

Onaydan sonra **yerelde**, ignored
`ios/App/App/HuaweiResources/HuaweiWearEngine.local.plist` dosyasına dört string
alanını girin: `clientID`, `clientSecret`, `schemeSecret`, `watchFingerprint`.
Gerçek değerleri repoya, JS'ye, `.env`/`VITE_*` içine veya PR'a koymayın. Dosya
Xcode'da native resource olarak paketlenir, WebView public klasörüne kopyalanmaz.
**Bu bir gizli kasa değildir:** Huawei'nin mobil SDK'sının istediği client/scheme
secret'ları uygulama paketinden çıkarılabilir. Bunları Diyanet/sunucu parolası
veya uygulamanın backend kimlik doğrulama anahtarı olarak asla kullanmayın.
Servis onayında yalnız gerekli izinleri alın; dağıtımdan önce bu Huawei mobil
kimlik bilgisi modelini ve kötüye kullanım sınırlarını ayrıca onaylayın.
Eksik/bozuk yapılandırma bağlantıyı açmaz; hata yanıtları gerçek değerleri içermez.

Telefon → Lite Wearable parmak izi, Android SHA-256 özeti DEĞİLDİR.
Huawei'nin formatı `saatBundleName_base64(raw public key)` biçimindedir.
Saatin **açık** P-256 imzalama sertifikasından yardımcı komutla üretilebilir:

```sh
node scripts/huawei-watch-fingerprint.mjs /yerel/yol/watch-public.cer
```

Çıktıyı yukarıdaki native plist'in `watchFingerprint` alanına yazın. Bu açık bir
kimliktir; imzalama anahtarı değildir. Saat → iPhone yönünde Huawei iOS uygulamaları
için sertifika parmak izi yoktur: iki taraf aynı **açık** `quran-ios-prayer-v1`
kimliğini kullanır. Bu değer sır değildir, yetkilendirme veya imzanın yerini tutmaz.
Saatin peer paketi `com.arfhause.kuran.multilang` olarak üretilir. Android SHA-256
veya Apple sertifikası istenmez.

```sh
npm run huawei:prepare
```

Bu komut resmî Lite Wearable SDK 5.0.2.306 arşivini indirir; Huawei'nin yayımladığı
SHA-256 ile doğrular. SDK dağıtıma/depolamaya eklenmez; `wearengine.js`, `peer.js`
ve `config.json` yerelde üretilir ve gitignore kapsamındadır. Bu ortamda resmî
CDN **HTTP 200, 0 byte** döndürdü; kontrol kasıtlı olarak başarısız oldu. Doğrulama
devre dışı bırakılmadı. Aynı resmî arşivi Huawei Developers üzerinden edinirseniz:

```sh
HUAWEI_LITE_SDK_ZIP=/yerel/yol/resmi-sdk.zip npm run huawei:prepare
```

DevEco Studio'da API 10 `[Lite] Empty Ability` / Lite Wearable projesi oluşturup
`wearables/huawei/entry/src/main` kaynak modülünü içine aktarın. Bu depo henüz
IDE'nin ürettiği, imzalanmış/yüklenebilir bir HAP veya doğrulanmış tam DevEco
build projesi içermez. Yuvarlak/dikdörtgen düzen `@system.device.screenShape`
ile seçilir; gerçek GT/FIT modellerinde metin/dokunma alanları doğrulanmalıdır.

## iPhone'dan FIT 4'e kurulum — şu an ve dağıtım sonrası

Kullanıcının ekranında **Huawei Health → Cihazlar → HUAWEI WATCH FIT 4 →
AppGallery** mevcut. Bu, normal mağaza kurulum yolunun bulunduğunu gösterir;
iOS Wear Engine P2P uyumluluğunu veya yayımlanmamış HAP yüklemeyi kanıtlamaz.

1. **Şu an:** imzalı HAP ve AppGallery dağıtımı olmadığı için bu PR'dan saatinize
   yükleyebileceğiniz bir dosya/bağlantı yok. iPhone Dosyalar uygulamasından HAP
   açmanın veya iPhone TestFlight'ın Huawei saate uygulama yüklemesinin doğrulanmış
   bir yolu bulunmadı; bunları kurulum yöntemi olarak önermiyoruz.
2. Huawei sertifikası/profili ve resmî DevEco Lite Wearable API 10 araçlarıyla gerçek
   HAP derlenip imzası doğrulanmalı. Debug profilinde cihaz UDID kapsamı, dağıtımda
   bundle/public-key eşleşmesi kontrol edilmeli. Özel anahtar ve parolalar yerelde
   kalmalı; paketleme, imzalama ve test henüz yapılmadı.
3. iPhone'dan kurulum için uygulamanın Huawei Health içindeki AppGallery'de FIT 4
   ve kullanıcının bölgesi için erişilebilir dağıtımı hazırlanmalı. Özel test
   dağıtımının iPhone/FIT 4'e sunulduğu Huawei tarafından ayrıca doğrulanmalı;
   bu PR mağaza yayını/test dağıtımı yapmaz. Android DevEco Assistant tarifini
   iPhone'a uyarlayıp çalışırmış gibi göstermiyoruz.
4. Dağıtım açıldıktan sonra: Huawei Health'i güncelle → Cihazlar → WATCH FIT 4 →
   AppGallery → **Namaz Vakitleri** uygulamasını bul → Yükle → saatte aç.
5. Güncel iPhone ana uygulamasını uygun Apple test/mağaza dağıtımından kur →
   Okuma merkezi → Namaz vakitleri → il/ilçe → Saatimi bul → Huawei Health izin
   ekranında onayla → FIT 4'ü seç → Saate eşitle. Telefon ancak saatin aynı paket
   için `stored` yanıtını alınca onay gösterir. SDK listesi boşsa bağlantı desteklenmiş
   sayılmaz; model/firmware/bölge ve izinleri Huawei ile kontrol edin.

Bu sıradaki Huawei onayı, imzalama ve dağıtım adımları tamamlanmadan telefonda
Bluetooth açık olması veya saatin Huawei Health'te "Bağlandı" görünmesi yeterli değildir.

## Doğrulama ve yayın kapıları

Yerel testler: `npm ci`, `npm run build`, `npm run test:run`,
`npm run test:ios:prayer`. Gerçek resmî XCFramework ile Xcode Debug simülatör
ve Release generic iOS derlemesi (imzalama kapalı) ayrıca çalıştırılır; sonuçlar PR'da.
Swift testleri native paket/ACK sınırı, iptal/geç yanıt ve dar deeplink yönlendirmesini
test eder; Huawei Health yetkilendirmesi, Bluetooth ve fiziksel cihaz testi değildir.
Yeni SDK ile ilk simülatör açılışında bulunan UIScene zorunluluğu kaynaklı kapanma
giderildi; iOS 27 simülatöründe WebView açılışı ve çalışan uygulama gözlendi.
Açılış sırasında bir Capacitor `JS Eval error` uyarısı da görüldü; uygulama WebView
yüklemesine devam etti. Bu uyarının kök nedeni henüz ayrıştırılmadı; temiz konsol
veya uçtan uca kullanıcı akışının tamamlandığı iddiası yoktur.

Testler sentetik saat değerleri ve sahte upstream/cihaz yanıtları kullanır;
bunlar gerçek namaz vakti veya Diyanet içerik doğruluğu iddiası değildir.
Paket sınırı, gün değişimi, eski/bozuk veri, kota/auth, eşzamanlı token yenileme,
yanlış şehir/ACK, yarım kayıt, tekrar, yarış ve saklama hataları kapsanır.
Mevcut Kur'an/mealler/transliterasyon JSON'ları ve okuma kayıt şeması değişmez.
Namaz tercihi/önbelleği ayrı `quran-prayer-center-v1` anahtarındadır; mevcut okuma
yedeği kapsamına eklenmemiştir.

Üretim öncesinde tamamlanması gerekenler: Diyanet hesabı ve gerçek yanıt şeması,
hizmet HTTPS/origin/kota/önbellek işletimi, Huawei izin ve iki yönlü imza eşleşmesi,
resmî saat SDK temini, DevEco paketleme/imzalama, fiziksel iPhone + FIT 4
üzerinde yeniden bağlanma/uyku/arka plan/pil testi. Haricî yayımlanan gizlilik
politikası ve mağaza veri beyanları bu yeni isteğe bağlı veri akışını yansıtmalı;
bu PR bunları dış sistemlerde yayımlamaz.

## Resmî kaynaklar

- [Diyanet API ve kota koşulları](https://awqatsalah.diyanet.gov.tr/)
- [Diyanet örnek model ve giriş sözleşmesi](https://github.com/DinIsleriYuksekKurulu/AwqatSalah)
- [Huawei iOS servis başvurusu](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/applying-wearengine-ios-0000001935664117/)
- [Huawei iOS SDK ve SHA-256](https://developer.huawei.com/consumer/en/doc/connectivity-Library/phone-sdk-cn-0000001656844234)
- [Huawei iOS yetkilendirme](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/request-user-authorization-ios-0000001920933293/)
- [Huawei iOS uyumlu cihaz sorgusu](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/check-availabla-dev-ios-0000001921237861/)
- [Huawei iOS mesajlaşma ve iOS kimliği](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/phone-send-message-ios-0000001875158886/)
- [Huawei Health üzerinden saat uygulaması yükleme](https://consumer.huawei.com/sg/support/content/en-gb16066729/)
- [Huawei Lite Wearable JS sözleşmesi](https://developer.huawei.com/consumer/en/doc/connectivity-References/point-to-point-message-0000001052164296/)
- [Lite Wearable açık anahtar parmak izi](https://developer.huawei.com/consumer/en/doc/connectivity-Guides/signature-0000001053969657)
- [Resmî saat SDK'sı ve SHA-256](https://developer.huawei.com/consumer/en/doc/connectivity-Library/litewearable-sdk-cn-0000001705004353)
