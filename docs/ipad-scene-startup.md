# iPad açılış düzeltmesi: tek UIScene

11 Aralık 2026 · `codex/fix-ipad-scene-startup`.
Taban: güncel `origin/main`, `2390c154b661b65e25c946309d59e786d47ff512`.

## Sorun ve dar kapsamlı düzeltme

Önceki cihaz çalışmasında iPadOS 27 üzerinde uygulama açılır açılmaz
`EXC_BREAKPOINT / SIGTRAP` ile kapanıyordu; kayıttaki ilk kare
`___UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption_block_invoke`
idi. Main, `UIMainStoryboardFile` ile eski uygulama-penceresi yaşam döngüsünü
kullanıyordu; scene manifesti yoktu.

Önceki iPad test kopyasında doğrulanan üç native değişiklik bu dala taşındı:

- `Info.plist`: tek `UIWindowSceneSessionRoleApplication` ve mevcut `Main`
  storyboard'u; `UIApplicationSupportsMultipleScenes=false`.
- `SceneDelegate.swift`: UIKit'in storyboard'dan yüklediği pencere kullanılır.
  Yeni pencere/Capacitor köprüsü/WebView/veri deposu oluşturulmaz. Eski
  `AppDelegate.window` referansı aynı pencereye bağlanır; ayrılmada yalnız
  hâlâ kendisine aitse temizlenir.
- `project.pbxproj`: delegate mevcut App target'ının Sources listesine eklenir.

Soğuk açılış URL/aktivite bilgileri ile çalışan uygulamadaki URL/universal-link
olayları, mevcut `ApplicationDelegateProxy` üzerinden iletilir. URL bağlamındaki
`openInPlace`, `sourceApplication` ve `annotation` korunur. Proxy imzaları
kurulu Capacitor 8 kaynağındaki `CAPApplicationDelegateProxy.swift` ile kontrol
edildi; Context7'de bu özel proxy örneği bulunamadı.

## İçerik ve kayıt güvencesi

İçerik/veri, depolama/store, Capacitor yapılandırması ve npm paket/lockfile
yollarındaki 53 takip edilen dosya main ile byte düzeyinde aynı doğrulandı.
`src/data` / `public/data` altındaki 28 dosya değişmedi; ayet, meal,
transliterasyon veya Bakara kaydı düzenlenmedi.

Üretim bundle ID'si `com.arfhause.kuran.multilang`, sürüm/build `1.0.9 (11)`,
iPhone+iPad cihaz aileleri, `AppDelegate.swift`, `Main.storyboard`, veri origin'i
ve kayıt şemaları korunur. Package.resolved/SPM veya bağımlılık değişikliği
taşınmadı. Xcode'un bağımlılık çözümlemesi yalnız Git dışındaki izole derleme
kopyasında gerçekleşti. Eski mağaza hazırlığı çalışma ağacı değiştirilmedi.

## Bu dalda çalıştırılan kontroller

- Temiz `npm ci --no-audit --no-fund`, `npm run build`: başarılı.
- Yeni native yapılandırma sözleşmesi düzeltmesiz main üzerinde **6 başarısız /
  1 başarılı** test verdi. Düzeltmeden sonra tüm **38 dosya / 372 test** geçti.
  Yedi yeni test yapılandırma/kaynak sözleşmesidir; Swift runtime testi değildir.
- `plutil -lint`: kaynak Info.plist ve Xcode proje dosyası geçerli.
- Xcode 27.0 (27A266a) ile gerçek **Debug iOS Simulator** ve **Release generic
  iOS** native derlemeleri geçti (`CODE_SIGNING_ALLOWED=NO`). Bu bir dağıtım
  arşivi veya imzalı IPA değildir.
- İki derlemenin işlenmiş Info.plist çıktısında üretim kimliği, sürüm, build,
  `[1,2]` cihaz aileleri, tek scene ve `App.SceneDelegate`/`Main` yapılandırması
  ayrıca kontrol edildi.
- Yeni, izole iPad Pro 13-inch (M4) / iPadOS 27.0 simülatöründe soğuk açılış,
  WebView ve gerçek uygulama ekranı görüldü.
- Aynı simülatörde yalnız test amaçlı ayrı bir fixture uygulama kopyası,
  `capacitor://localhost` origin'ine eski v2 kayıt ve ayrı eski not anahtarını
  yazdı. Uygulama kaldırılmadan, bu dalın değiştirilmemiş web çıktılı native
  derlemesi üzerine kuruldu. Üç anahtarın değerleri salt okunur SQLite
  kontrolünde **birebir aynı** kaldı: bir not, bir yer imi, 45. ayette okuma
  konumu, eski elle konmuş işaret ve koyu tema. Gerçek uygulama ekranında da
  konum/sabit işaret ve iki kayıt sayacı görüldü.
- Son uygulama aynı PID ile **97 saniye** boyunca açık kaldı. Paket içindeki
  **155 web dosyası** üretim `dist` çıktısıyla birebir eşleşti; test fixture
  betiğinin son uygulamaya karışmadığı doğrulandı.
- `git diff --check` ve korunmuş yollarda main karşılaştırması temiz.

Derleme günlükleri, test fixture'ı, doğrulama betiği/JSON'u ve simülatör
görüntüleri yalnız yerel `~/.local/share/kuran-app/ipad-scene-pr-20261211.5qBx1N/`
dizininde tutuldu; PR'a uygulama paketi, kişisel veri veya imzalama malzemesi eklenmez.

## Sınırlar

Bu dal fiziksel iPad/iPhone'a yüklenmedi; önceki fiziksel iPad açılış onayı bu
dal için yeni cihaz testi sayılmıyor. Sentetik v2 fixture testi, gerçek eski
üretim uygulaması ikilisinden güncelleme veya bütün kullanıcı kayıtlarının
kanıtı değildir. Gerçek kullanıcı verisi okunmadı, silinmedi, geri yüklenmedi;
mevcut üretim uygulamasına kurulum/kaldırma yapılmadı.

Arka plan sesi, tam deeplink akışları ve tüm cihaz/OS sürümleri için kapsamlı
native QA bu işin sonucu olarak sunulmaz. Font/dijital tasarım PR'ları ve
Huawei kodu bu dala taşınmadı. PR #24 taslak kalır; mağazaya gönderim veya
main'e birleştirme yapılmadı.

Kaynak: [Apple — UIScene yaşam döngüsüne geçiş](https://developer.apple.com/documentation/uikit/transitioning-to-the-uikit-scene-based-life-cycle).
