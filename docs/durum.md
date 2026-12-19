---
tags: [proje/kuran, durum]
guncelleme: 2026-12-11
ios: "1.0.9 build 8 — gonderim bekliyor"
android: "1.0.9 versionCode 9 — Google incelemesinde"
---

# Durum

Açık işler ve her platformun hangi aşamada olduğu. Oturum başında okunur, iş
bitince güncellenir. Tekrar eden sürüm çıkarma tuzakları burada değil
[CLAUDE.md](../CLAUDE.md) içinde — orası her birini gerekçesiyle tutuyor,
burası yalnızca "şu an nerede kaldık" sorusunu cevaplıyor.

## Birleşik yayın adayı — 11 Aralık 2026

`codex/release-reader-onboarding`, main `2390c154` üzerinden #22/#23/#26/#27
işlerini bir araya getirir; main'deki onaylı modern amblem korunur. 9 dilde
tanıtım ve 36 yeni mağaza görseli, iki okuyucuda yerel Scheherazade, açık/koyu
tema ve iPad UIScene düzeltmesi aynı adayda bulunur. **529 test**, web derlemesi
ve **19 tarayıcı senaryosu** geçti. Android AAB derlendi ama imzasızdır.

Yalnız mevcut “Quran iPad Test” yerinde 1.0.9 (13)'e güncellendi; özel yerel
yedek alındı, ana kayıt kurulumdan sonra birebir korundu. Yeni açılış girişimi
iPad kilitli olduğundan doğrulanamadı; kullanıcı ekran onayı beklenir. Üretim
uygulamasına dokunulmadı. Veri korpusları değiştirilmedi; PR #24 taslak kalır.
Main'e birleştirme veya mağaza gönderimi yapılmadı. İmzalama, son mağaza
sürüm numaraları ve kalan gerçek cihaz kapıları:
[Yayın adayı raporu](release-reader/README.md).

## iPad açılış düzeltmesi — 11 Aralık 2026

`codex/fix-ipad-scene-startup`, güncel main (`2390c154`) üzerinden ayrıldı.
Önceki test kopyasındaki UIScene düzeltmesi yalnız üç native dosya olarak
taşındı; yedi yapılandırma regresyonu eklendi. Web derlemesi, 38 dosya / 372
test, Debug simülatör ve imzasız Release iOS derlemeleri geçti. İzole iPadOS
27 simülatöründe açılış ve sentetik eski v2 kayıtlarla yerinde kurulum kontrolü
başarılı; gerçek kullanıcı kayıtlarına dokunulmadı. Metin/kayıt kaynakları ve
uygulama kimliği değişmedi. Ayrıntı: [iPad açılışı](ipad-scene-startup.md).

Bu dal fiziksel cihaza veya mağazaya yüklenmedi; main'e birleştirilmedi.
PR #24 taslak kalır. Üstteki mağaza durum alanları bu görevde konsollardan
yeniden doğrulanmadı; yeni yayın onayı veya güncel mağaza durumu sayılmamalı.

## CDN font 404 ve çevrimdışı font — 9 Aralık 2026

`codex/fix-cdn-font-fallback`, güncel `main` (`1c3b496`, PR #21 sonrası)
üzerinden ayrı çalışma ağacında hazırlandı; PR incelemesine hazır, henüz
main'e birleştirilmedi.

- İki 404 veren jsDelivr font URL'si kaldırıldı. Kullanılamayan KFGQPC
  seçeneği artık sunulmuyor; eski kayıt Amiri Quran ile gösteriliyor ve
  ayarlarda neden açıklanıyor. Tercih okuma sırasında değiştirilmez.
- Mevcut paketli font dosyası aynen korunuyor. Başarılı PWA kurulumunda
  `kuran-fonts-v1` önbelleğine alınıyor; mevcut ses, Mushaf ve dinamik
  önbellekler korunuyor. Sabit aynı-kaynak fontta `Vary: Origin` farkının
  çevrimdışı eşleşmeyi kaçırması da testle yakalanıp giderildi.
- Açık ve koyu tema korundu; normal okuyucunun mobil/tablet görünümü ve
  metnin aynı kalması iki temada da doğrulandı. Sistem teması seçeneği ve
  Mushaf/Dijital mod menüleri bu pakette değiştirilmedi.
- Temiz kurulum, **36 dosya / 371 test**, üretim derlemesi, Capacitor sync
  ve iOS plist/proje kontrolleri başarılı. 35 yeni regresyon senaryosu var.
- HTTP/dış font önbellekleri temizlenip ağ kesilince font önbellekten 200
  döndü; önbelleksiz kontrol isteği 503 döndü. Okuyucuda Amiri Quran glif
  kullanımı ve çevrimdışı 1080×1080 ayet kartı üretimi doğrulandı.
- 15 veri JSON'u, Bakara kayıtları ve paketli font main ile bayt düzeyinde
  aynı. Kaynak/lisans atfı, şema, bağımlılıklar ve uygulama sürümü değişmedi.
  Fiziksel cihaz veya paketlenmiş Electron testi yapılmadı.

Ayrıntı ve sınırlar: [Font düzeltmesi](font-offline.md).

## Dijital Mushaf ve açılış deneyimi — 9 Aralık 2026

`codex/digital-mushaf-verse-layout`, güncel `main` (`1c3b496`, PR #21 sonrası)
üzerinden ayrı çalışma ağacında hazırlandı. Önceki tamamlanmamış
`codex/mushaf-digital-controls` çalışması korunuyor; bu pakete görsel Mushaf
menü değişiklikleri veya bağımsız PR #22 font değişiklikleri alınmadı.

- Onaylanan sade ayet düzeni: ince ayraç/madalyon, tek kompakt alt çubuk,
  mobilde açılır meal ve yatay geniş tablette seçili ayetle hizalı meal paneli.
  Açık/koyu tema, font/yazı boyutu, ses takibi ve ayet bazlı not/işaret korunur.
- Yalnız doğrulanmış 37 Türkçe aralık tek meal olarak sunulur. Sayfa sınırı
  aralığı bölse de tam aralık etiketi korunur; eşit metinler otomatik gruplanmaz.
  Arapça metin doğrudan paketli korpustan gelir, bu mod ayrı kelime API'si istemez.
- Temiz kurulum, **37 dosya / 411 test** ve üretim derlemesi başarılı.
  15 veri JSON'u main ile bayt düzeyinde aynı; 114 sure/6236 ayet ve Bakara'nın
  286 kaydı doğrulandı. Yeni bağımlılık, şema veya mağaza sürümü değişikliği yok.
- Mobil/tablet açık-koyu görünüm, yön değişimi, 320 px büyük yazı, Urduca RTL,
  çevrimdışı yeniden açma ve kayıt hatası/yeniden kaydetme tarayıcıda doğrulandı.
- Eski yoğun animasyonlu intro sade gece mavisi açılışla değişti; açık/koyu
  tema, seçili dil ve azaltılmış hareket tercihi kullanılır. İki aşamalı
  zamanlayıcı temizliği var. Tanıtım okuma merkezi, sabit işaret ve yedeklemeyi
  anlatır; eski tamamlandı kaydı korunur.
- Saat isteği netleşti: Apple Watch ve Huawei WATCH GT/FIT'te Kur'an okuyucu
  değil, telefondaki ana uygulamadan şehir/vakit eşitleyen namaz vakti eşlikçisi.
  Bu tur yalnız tasarım; depoda namaz vakti kaynağı veya yerel saat köprüsü yok.
  Yüklenebilir saat uygulaması ya da çalışan eşitleme bu PR'a eklenmedi.
- [Taslak PR #23](https://github.com/mtkaya/kuran-app/pull/23) hazır;
  henüz main'e birleştirilmedi. Fiziksel cihaz,
  native arşiv ve mağaza yayını bu paket kapsamında yapılmadı.

Ayrıntı ve sınırlar: [Dijital Mushaf](digital-mushaf-reader.md).

## Kaydedilemeyen değişiklik uyarısı — 9 Aralık 2026

`codex/unsaved-changes-warning`, güncel `main` (`a768a71`, PR #20 sonrası)
üzerinden ayrı çalışma ağacında hazırlandı.
[PR #21](https://github.com/mtkaya/kuran-app/pull/21) son incelemesi tamamlandı;
uygulama kodunda ek düzeltme gerektiren birleştirme engeli bulunmadı.

- Not, yer imi, ayarlar, otomatik/sabit konum ve dil tercihi yazılamazsa
  kaybolmayan bir uyarı ve **Yeniden kaydet** düğmesi gösteriliyor. Ayarlar,
  not, okuyucu ve yedekleme pencerelerinde de yeniden deneme erişilebilir.
- Uyarı ancak tüm bekleyen anahtarlar kaydedilince kalkıyor. Başarısız/kısmi
  deneme veya dosyaya yedekleme, cihaza kaydetme başarısı sayılmıyor.
  Kaydedilemeyen not için başarı toast'ı ve otomatik konum için yanıltıcı
  "Otomatik kaydedildi" etiketi gösterilmiyor.
- Destekleyen tarayıcılarda bekleyen değişiklik varken kapatma/yenileme
  uyarısı var; uygulama içi gezinme engellenmiyor. Mobil zorla kapatma ve
  işletim sistemi sonlandırması engellenemez; bellek kalıcı yedek değildir.
- Temiz kurulum, **34 dosya / 336 test** ve üretim derlemesi başarılı.
  Kota/okuma hatası, kısmi kayıt, dil, modal yeniden deneme ve yedekleme
  ayrımı için 35 yeni regresyon senaryosu var. Mobil/tablet, 320 px büyük
  yazı ve RTL için üretim tarayıcısı kontrolü yapıldı; fiziksel cihaz testi yok.
- Şema/kayıt anahtarları, mevcut 15 veri JSON'u, Bakara ve kaynak/lisans
  atfı değişmedi. Yeni bağımlılık veya mağaza sürümü eklenmedi.
- Son kontrolde temiz kurulum, 336 test ve derleme tekrar geçti. Gerçek
  tarayıcıda not yazılıp dilin yazılamadığı ve dil yazılıp notun yazılamadığı
  iki kısmi yeniden denemede de uyarı kaldı. Okunamayan/bozuk ana kayıtta
  sıfır yazım doğrulandı; son düzenleme başarılı yeniden deneme ve sayfa
  yenilemesinden sonra korundu. İndirilen yedek güncel düzenlemeyi içerirken
  cihazdaki uyarı kaldı. 15 veri JSON'u ve Bakara ayrıca main ile karşılaştırıldı.
- Tarayıcı kontrolündeki iki harici KFGQPC font 404'ü `src/index.css:23-24`
  içinde main'de de bulunan isteklere ait; bu PR font tanımını değiştirmiyor.
  Bu mevcut CDN sorunu ayrı iş olarak takip edilmeli; fiziksel cihaz testi yok.

Ayrıntı ve sınırlar: [Kaydetme durumu](unsaved-changes.md).

## Kişisel okuma merkezi ve yedekleme — 9 Aralık 2026

`codex/reading-hub-backup`, güncel `main` (`0856e75`, PR #19 sonrası) üzerinden
ayrı çalışma ağacında hazırlandı. Eski PR #17 birleştirilmedi; ilgili parçalar
güncel okuyucuya uyarlandı.

- Gece mavisi okuma merkezi ana sayfaya alındı. PR #19'un mobil/tablet
  okuyucusu ve ortak meal sunumu korunuyor; not, yer imi ve dosya yedeğine
  merkezden ulaşılabiliyor.
- v3 şeması otomatik `lastRead` ile sabit `readingMarker` alanını ayırıyor.
  Eski elle konmuş işaret/koordinatlar ve ayrı not anahtarı güvenle taşınıyor;
  silinen v3 notları eski anahtardan geri gelmiyor.
- Doğrulanan JSON dosyası için önizleme, varsayılan birleştirme, ek onaylı
  değiştirme, isteğe bağlı ayar/dil geri yükleme ve önceki veriyi kurtarma
  dosyası olarak indirme eklendi. Dosyalar şifreli değil; internete yüklenmiyor.
- Temiz kurulum, **32 dosya / 301 test**, üretim derlemesi, Capacitor sync ve
  iOS plist/proje kontrolü başarılı. Üretim tarayıcısında gerçek indirme ve
  geri yükleme akışları doğrulandı.
- Mevcut 15 veri JSON'u ve Bakara'nın tüm Arapça/Türkçe kayıtları main ile
  aynı. Kur'an, meal veya okunuş metni değiştirilmedi.
- [PR #20](https://github.com/mtkaya/kuran-app/pull/20) son incelemesindeki iki
  güvenlik engeli aynı dalda giderildi. Kaydedilemeyen kişisel değişiklikler
  oturum belleğinde tutuluyor; dışa aktarma, birleştirme ve kurtarma kopyası
  bunları içeriyor. Başarılı yazımda tekrar kaydediliyor; başarısız geri
  yükleme bekleyen değişiklikleri silmiyor.
- Yedekleme/geri yükleme, okunamayan kaydı boş veri saymıyor. Ana/eski not
  anahtarının okuma hatası işlemi durduruyor; bozuk JSON/koleksiyon veya
  desteklenmeyen sürümden başarılı kısmi yedek üretilmiyor. Normal yazım da
  okuma hatasında varsayılanlarla mevcut veriyi ezmiyor.
- 31 yeni regresyon senaryosu ve üretim tarayıcısında kota/okuma hatası
  enjeksiyonu geçti. İndirilen güncel ve kurtarma JSON'larında düzenleme
  korundu; okuma hatasında dosya/başarı yok, geri yüklemede yazım yok.
- Bekleyen değişiklikler kalıcı yazım/dosya yedeği tamamlanana kadar yalnız
  bellektedir; yenileme/kapanma bu belleği korumaz. Fiziksel cihaz testi,
  native arşiv ve mağaza yayını yapılmadı.

Ayrıntı, migration davranışı ve sınırlar:
[Kişisel okuma merkezi](personal-reading-center.md).

## Mobil/tablet okuyucu — 8 Aralık 2026

`codex/shared-meal-reader`, güncel `main` (`be472e2`, PR #18 sonrası) üzerinden
ayrı çalışma ağacında geliştirildi.

- Gece mavisi normal okuyucu: ferah ayet alanı, tek kompakt alt çubuk,
  yatay tablette içindekiler sütunu; dikey/nar ekranda çekmece.
- Kaynakta açıkça etiketlenmiş 37 `tr.diyanet` aralığının ortak meali bir kez
  gösteriliyor. Benzer metinler kendiliğinden gruplanmıyor. Arapça, meal,
  tefsir ve okunuş korpusları değişmedi; Bakara kayıtları da aynen korundu.
- Ses/not/yer imi ayet bazında; kopya/kart tüm aralığı doğru referansla
  taşıyor. İşaretle mevcut yer imidir, otomatik konumdan ayrıdır. Ekran ve
  yazı boyutu değişimlerinde seçili ayet korunur.
- `npm ci --no-audit`, `npm run test:run` (**23 dosya / 199 test**),
  `npm run build` ve canlı kaynak doğrulaması başarılı. Mobil/tablet,
  320 px büyük yazı ve Urduca RTL tarayıcı kontrolü tamamlandı.
- [PR #19](https://github.com/mtkaya/kuran-app/pull/19): son inceleme onaylandı.
  Güncel `main` ile 14 mevcut veri JSON'u bayt düzeyinde aynı; Bakara'nın
  286 Arapça ve 286 Türkçe kaydı ayrıca birebir karşılaştırıldı. Temiz kurulum,
  199 test, üretim derlemesi ve kaynak doğrulaması tekrar geçti. Ardışık ayet
  seçimi ve yer imi hedefi tarayıcıda doğrulandı. Mağazaya gönderilmedi;
  native cihaz/arka plan ses testi yapılmadı.

Ayrıntı ve kaynak tekrar kontrol komutu:
[Ortak meal okuyucusu](shared-translation-reader.md).

## Meal aktarımı — 8 Aralık 2026

`codex/fix-ali-imran-177-178` dalı güncel `main` (`53fea52`) üzerinden açıldı.

- Yalnızca Âl-i İmrân 177–178'in Türkçe meal `text` alanları, doğrulanmış
  [Tanzil tr.diyanet](https://tanzil.net/trans/tr.diyanet) metniyle birebir
  değiştirildi; yazım veya noktalama normalizasyonu yapılmadı. Düzeltmenin
  kaynak geçmişi [Tanzil günlüğünde](https://tanzil.net/trans/log/tr.diyanet/2).
- İki ayet için kaynak URL'si, indirme tarihi ve SHA-256 içeren çevrimdışı
  test fikstürü eklendi. Kaynak metin ve okuyucu veri yükleyicisi testleri,
  eski veride başarısız olup düzeltmeden sonra geçti.
- Bakara'nın 286 ayeti ve hedef dışındaki 6.234 meal kaydı, `main` özetleriyle
  korunuyor. Arapça metin, okunuş ve diğer dil dosyaları değiştirilmedi;
  başka bir Diyanet edisyonuna geçiş yapılmadı.
- Doğrulama: temiz `npm ci --no-audit`, `npm run build` ve `npm run test:run`
  başarılı; **18 dosya / 134 test**, bunların 7'si yeni regresyon testi.
  Mağaza yayını veya native arşiv üretilmedi.

## Geliştirme — 8 Aralık 2026

`codex/reading-reliability` dalında ilk güvenilirlik paketi hazır:

- Kişisel notlar mevcut `kuran-app-notes` anahtarından kayıt bazında
  doğrulanıyor; bozuk veri `kuran-app-notes-corrupt` anahtarında yedekleniyor,
  geçerli notlar korunuyor.
- Görsel ve dijital Mushaf'ta **Sesi takip et** kontrolü var. Elle sayfa
  çevirmek takibi durduruyor; duraklatılmış ses okunan sayfayı değiştirmiyor.
- Aramada eski sorgu/dil/filtre istekleri iptal ediliyor; kısa sorgular eski
  sonuçları temizliyor. Türkçe büyük İ ve birleşik Unicode harfleri eşleşiyor.
- Doğrulama: `npm run build` başarılı, `npm run test:run` **17 dosya / 127 test**
  başarılı. Kur'an, meal ve okunuş veri dosyalarında değişiklik yok.

Aşağıdaki mağaza durumları 2 Eylül 2026 kaydıdır; bu geliştirmede mağaza
konsolları yeniden kontrol edilmedi.

## Açık işler

- [ ] **iOS 1.0.9 gönderimi** — App Store Connect → Distribution → 1.0.9 →
      build **8** → Add for Review. Reddedilen build 10 seçiliyse önce kaldır.
- [ ] **Yaş derecelendirmesi** — App Information'daki sosyal medya soruları,
      hepsi *Hayır* 📅 2026-09-07

> [!IMPORTANT]
> Build 8'i Xcode Cloud üretti, Apple'ın kendi makinelerinde. Yeniden derleme
> gerekmiyor — sadece seçilip gönderilecek.

> [!WARNING]
> Geliştirme makinesi beta macOS çalıştığı sürece **yerelde alınan arşiv App
> Store'a kabul edilmiyor** (`ITMS-90111`), Xcode sürümlü olsa bile. O durumda
> derlemeyi Xcode Cloud yapmalı; `main`'e her push zaten bir derleme tetikliyor
> ve sonucu App Store Connect'e teslim ediyor.

### Yaş derecelendirmesi — cevaplar

Kodda doğrulandı: hesap yok, kullanıcılar arası mesajlaşma yok, içerik akışı
yok, kullanıcı içeriği hiçbir yere yüklenmiyor. Ayet kartı paylaşımı işletim
sisteminin paylaş menüsünden gider, uygulama içinde sosyal katman değildir.
Gömülü tarayıcı da yok; dış bağlantılar sistem tarayıcısında açılır.

| Soru | Cevap |
|---|---|
| Kullanıcı içeriği paylaşımı | Hayır |
| Kullanıcılar arası mesajlaşma | Hayır |
| Görünür kullanıcı profilleri | Hayır |
| İçerik akışı / keşfet | Hayır |
| Sınırsız web erişimi | Hayır |

## Beklemede

- **Android 1.0.9 (versionCode 9)** — Google incelemesinde, üretime tam dağıtım
  kuyrukta. Yapılacak bir şey yok.

## Sürümler

| Platform | Yayında | Hazırlanan |
|---|---|---|
| iOS | 1.0.8 | 1.0.9 (build 8) |
| Android | 1.0.8 | 1.0.9 (versionCode 9) |

## 1.0.9'da çözülenler

- Mushaf'ta "son okunan" şeridi ayarlar düğmesinin altında kalıyordu; şerit
  `z-30`, başlık `z-50` olduğu için etiketin üstüne biniyordu.
- Arapça yazı tipi CDN'den indirilemediğinde metin işletim sisteminin Arapça
  fontuna düşüyordu. `arabicFontStack()` artık pakete gömülü Amiri Quran'ı ve
  genel bir yedeği sona ekliyor — en kötü ihtimalle yanlış stil çıkıyor, yanlış
  yazı sistemi değil.
- Okunuş korpusu tamamlandı: 114 sure, 6236 ayet.

Mağaza metinleri ve teknik ayrıntı: [1.0.9 sürüm notları](release-notes/1.0.9.md)

## Sonraki sürüm çıkarılırken

```bash
npm run test:run
./scripts/build-signed-bundle.sh    # Android: imzalı AAB + imza doğrulama
./scripts/build-ios-archive.sh      # iOS: arşiv + toolchain/sürüm doğrulama
```

İkisi de yanlış sürümü ya da yanlış toolchain'i yüklemenin sonunda değil,
başında yakalar. Gerekçeleri [CLAUDE.md](../CLAUDE.md) içinde.
