# Intro, arayüz dilleri ve Android internal test hazırlığı — 19 Aralık 2026

Dal: `codex/intro-i18n-android-internal`, yayın adayı PR #28 / `fb88f23` üzerine.
Main ve Huawei PR #24 değiştirilmedi. App Store'a gönderilmiş 1.0.10 (16)
paketi değiştirilmedi/geri çekilmedi. Bu takip paketi üretime çıkarılmadı.

## Intro: doğrulanan durum ve yapılan düzeltmeler

- Cihazda **Quran iPad Test 1.0.9 (13)** bulundu; App Store'a yüklenen (16)
  bu ayrı geliştirme kopyasını güncellememiş. Eski ekranın görüntüsü alınmadığı
  için yalnız bu sürüm farkı, her görsel şikâyetin kesin kökü diye sunulmaz.
- Aynı test bundle kimliğiyle **1.0.10 (18)** geliştirme imzalı paket üretildi;
  uygulama silinmeden güncellendi. Test kopyası adı korundu. Üretim iPad
  uygulamasına dokunulmadı, iPhone'a yeni uygulama yüklenmedi.
- Başlangıçta iPad kilitliydi; kullanıcı açtıktan sonra başlatma başarılı.
  Kullanıcı **sürüm (18) ve yeni amblemli tanıtımı gördüğünü** teyit etti.
- Ayarlar artık yerel sürümü, native build numarasını ve uygulama adını gösterir.
  **Tanıtımı tekrar göster** eylemi mevcut `hasSeenTutorial` kaydını sıfırlamaz;
  geçmiş kullanıcılar her açılışta yeniden tanıtıma zorlanmaz.
- Ayrı bir önbellek açığı testte doğrulandı: eski HTML dinamik önbellekteyken
  yeni HTML yerine eski intro sunulabiliyordu. HTML gezinmeleri network-first
  oldu; offline durumda son kullanılabilir HTML korunur. Native paketlerde
  uygulamanın web SW kaydı kaldırılır/yeni kayıt açılmaz. Ses, Mushaf, font
  önbellekleri ve localStorage silinmez. Bu, iPad'deki görselin kesin sebebi
  olarak sunulmaz; ayrı doğrulanmış regresyon korumasıdır.

## Arayüz yerelleştirmesi

Notlar sayfası/paneli/modalı, silme onayı, tarih gösterimi; okuma modu ve
Mushaf gezinme menüleri; cüz/nüzul sayfaları; ayarlar, tema/erişilebilirlik
etiketleri ve PWA kurulum/güncelleme/bağlantı uyarıları 9 dile bağlandı.
Kullanılmayan tefsir/ilgili içerik ekranları artık kesinleşmemiş AI/gelecek
özellik sözü yerine yerelleştirilmiş kullanılabilirlik açıklaması gösterir.
Kaynak adları ve örnek dini metinler değiştirilmedi. Ana dil editörü incelemesi
tamamlanmış değildir.

## Android internal test paketi

- Play Console'da doğru uygulamanın **7** yüklemesi okundu; en yüksek kod **9**.
  Hazırlanan paket **1.0.10 (10)**, `com.arfhause.holyquran.indexed`, target **36**.
- Console'dan indirilen güncel **yükleme** sertifikası ile yerel yeni anahtar
  sertifikası SHA-1 eşleşir: `1E:80:46:07:D9:B3:FA:CA:68:96:2B:ED:7C:99:DC:29:BC:DE:BC:44`.
  Uygulama imzalama anahtarı değiştirilmedi; eski JKS dosyasının hash'i aynı.
- Yeni anahtarla AAB üretildi; `jarsigner -verify` ve sertifika kontrolü geçti.
  **775 web dosyası** dist ile aynı, `.so` yok. Gradle `:app:testDebugUnitTest` geçti.
- AAB SHA-256: `e0437ded5cc3137abc2c64e91258a958be7ed6d021ca1540161caa829943c106`.
- Parolalar yalnız özel yerel girdide kaldı; dosya 600, dizin 700. Girdi
  oluşturucu depo içine yazmayı ve mevcut dosya üzerine yazmayı reddeder.
  Derleme yeni özel çıktı dizinini kullanır; önceki AAB'ler korunur.
- **Paket hazırlandı; Play'e yüklenmedi, internal/üretim yayını başlatılmadı.**
  Gerçek Android cihaz bağlı değildi; cihaz testi yapılmadı.

## Veri koruması ve doğrulama

- **50 dosya / 590 test** başarılı.
- **19** okuyucu/tema/font/yön/9 dil intro/offline tarayıcı senaryosu geçti.
- Ek **6** mobil/tablet × Türkçe/İngilizce/Arapça senaryoda not görünümü,
  ayarlardan üç adımlı tanıtımı yeniden açma ve kayıtları değiştirmeme geçti.
- **28** veri dosyası ve eski Amiri fontu main ile bayt düzeyinde aynı;
  **114 sure / 6236 ayet** yalnız yapısal kontrol. Ayet, meal ve okunuş değişmedi.
- iPad WebKit verisi güncelleme öncesi özel yerel dizine kopyalandı. Tam Library
  kopyası, iOS'un korunan SplashBoard dosyasında durduğu için WebKit ve
  Preferences ayrıca kopyalandı. Bu, tam cihaz yedeği değildir. Ham veriler Git'e konmadı.
- Kurulumdan sonra `kuran-app-data` ve `quran-app-language` **birebir aynı**.
  Açılış sonrası karşılaştırmada **notlar, yer imleri ve sabit işaret aynı**;
  otomatik konum ve okuma modu değişmiş. Kullanıcının okuma ekranını deneyip
  denemediği teyidi bekleniyor; tüm kayıtlar açılış sonrasında bayt düzeyinde
  aynı denmiyor. Eski yerel kopya korunuyor; hiçbir kayıt geri yazılmadı.

Makine okunur sonuç: [intro-internal-20261219.json](intro-internal-20261219.json).

## Kalan yayın adımları

1. Otomatik konum değişikliğini kullanıcı etkileşimiyle ayır; gerekiyorsa incele.
2. İmzalı AAB'yi internal test kanalına yükleyip Play'in paket doğrulamasını al.
3. Gerçek Android ve iPhone'da yükseltme/çevrimdışı/ses/erişilebilirlik testi.
4. PR incelemesi ve açık onayla ilgili yayın dalına birleştirme. PR #24 taslak kalır.
