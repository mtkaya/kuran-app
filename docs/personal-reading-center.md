# Kişisel okuma merkezi ve dosyaya yedekleme

Başlangıç: `main` / `0856e75` (PR #19 sonrası). Dal:
`codex/reading-hub-backup`. Eski PR #17'deki ilgili temel bileşenler yeniden
incelenip uyarlandı; eski App/Reader bütünü veya veri dosyaları taşınmadı.

## Görünüm ve davranış

Ana sayfa (`/`, ayrıca `/reading-center`) gece mavisi okuma merkezidir.
Otomatik konum, sabit işaret, not/yer imi sayıları ve yedekleme birlikte
görünür. Sure araması, liste/ızgara ve okuma modu seçimi korunur. Eski sure
listesi `/surahs` adresinde de bulunur. Mevcut açık/koyu tema ve font
tercihleri değiştirilmez; koyu tema PR #19'un gece mavisi paletini kullanır.

- **Otomatik konum:** `lastRead`; okuma/kaydırma ve sayfa değişimini izler.
- **Sabit işaret:** `readingMarker`; sadece kullanıcı koyar/taşır/kaldırır.
  Görsel Mushaf'ta sayfa, edisyon ve uzun basış koordinatları da korunur.
- **Yer imleri:** bağımsız ayet koleksiyonu; sabit işaret değildir. Normal
  okuyucunun bayrağı sabit işarettir; yer imi işlemi Diğer menüsündedir.
- Normal okuyucu tek kompakt alt çubuğu ve doğrulanmış ortak meal düzenini
  korur. Sabit işaret açılırken çalışan ses hedefi başka ayete/sayfaya
  taşımaz; ses takibi yeniden kullanıcı tarafından etkinleştirilebilir.
- Açılış hedefi, otomatik takip veri yazmaya başlamadan yakalanır. URL'deki
  okuma modu/edisyon bir kez uygulanır; sonraki ayar değişikliğini kilitlemez.
- Üretimde kayıtlı ayet adresini doğrudan açma/yenilemede göreli JS yolları
  `/surah/assets` altına kaçıyordu. Origin kökünde çalışan web/native için
  bootstrap base eklendi; Electron `file:` adreslerinde göreli taban korunur.
  Sunucunun SPA yollarında index.html döndürmesi hâlâ gereklidir.
- Yumuşak kaydırmadaki ara görünürlük olayları açık gezinme hedefini geri
  yazamaz. Kaydırma durulana kadar geçiş korunur; kullanıcı dokunma/tekerlek
  hareketiyle müdahale ettiğinde normal takip tekrar çalışır.

Sayfa tabanlı konumlar merkezde sayfa numarasıyla gösterilir. Eski sayfa
eşleme kodu bazı ayet konumlarını yaklaşık hesapladığından bunlar yeni bir
"kesin ayet" iddiası olarak sunulmaz. Kayıtlı sayfa aynen geri açılır.

## v1/v2 → v3 geçişi

Anahtar değişmez: `kuran-app-data`. Yeni şema sürümü 3'tür. Eski
`lastRead.manual` veya koordinatlı işaret bağımsız `readingMarker` alanına
alınır; otomatik kopyadan `manual` ve koordinatlar çıkarılır. Böylece eski
işaret korunurken otomatik okuma takibi devam edebilir.

Eski kayıtta okuma modu yoksa sayfasız konum normal okuma, koordinatlı konum
görsel Mushaf kabul edilir. Sayfalı ama koordinatsız eski kayıtta mevcut
Mushaf/dijital tercihi kullanılır; mevcut tercih normal ise görsel Mushaf'a
düşülür. Bu, eski kaydın saklamadığı bilgiyi geri getirmez; sayfa korunur.

Notlar tek anahtar içindeki `notes` dizisinde kanonikleşir. Eski ayrı
`kuran-app-notes` anahtarı silinmez. v1/v2'de iki kaynaktaki notlar ID'ye göre
birleşir; yeni `updatedAt` kazanır, eşitlikte gömülü kayıt korunur. v3
yazıldıktan sonra kanonik boş dizi de geçerlidir: silinen notlar eski
anahtardan tekrar diriltilmez. Bozuk kayıtların mevcut kurtarma anahtarları
korunur.

## Dosya biçimi ve geri yükleme

UTF-8 JSON; `format: kuran-app-backup`, yedek sürümü 1, veri şeması 3.
Notlar, yer imleri, iki okuma konumu, görünüm/okuma ayarları ve dil taşınır.
Kur'an/meal/okunuş metni, ses, indirilen içerik veya imzalama bilgisi taşınmaz.
Dosya **şifrelenmez**; kullanıcıya notların düz metin olduğu açıkça gösterilir.
Dosya uygulama tarafından internete yüklenmez.

İçe alma üst sınırı 5 MiB'dir. JSON/format/sürüm, alan tipleri, tekrar eden
kimlikler, 114 sure sınırları, yerel–global ayet tutarlılığı, sayfa ve
koordinat aralıkları yazmadan önce doğrulanır. Kullanıcı dosyası dini metni
değiştiremez; yalnız izin verilen kişisel alanlar içe alınır.

Dosyayı seçmek yalnız önizleme oluşturur. Varsayılan **birleştir** kipinde
not ID'si/yer imi sure–ayet anahtarına göre daha yeni kayıt kazanır; eşitlikte
mevcut kayıt korunur. Konumlar zaman damgasıyla seçilir. **Değiştir** kipi
ayrıca onay kutusu ister. Görünüm ve dil yalnız ayrı tercihle geri yüklenir.
Uygulama, dosya seçildikten sonra eklenen güncel notları da birleştirmeye
dahil eder; eski önizleme anlık görüntüsünü mevcut veri diye kullanmaz.

Her geri yükleme denemesinde önce `kuran-app-before-restore` anahtarına
mevcut verinin **tek yerel kopyası** alınır. Kopya veya kanonik veri yazımı
başarısızsa başarı bildirimi verilmez; mevcut ana kayıt değişmez. Bu alan
tarihçe değildir; sonraki denemede yenilenir. "Önceki veriyi dosyaya kaydet"
düğmesi, bu kopyayı doğrulanmış yedek olarak indirmeye ve normal önizleme
akışından geri getirmeye imkân verir. Tarayıcı verisini temizlemek yerel
kopyayı da siler; kalıcı yedek kullanıcının sakladığı dosyadır.

### Son incelemede giderilen iki güvenlik sorunu — 9 Aralık 2026

Kota/izin hatasıyla diske yazılamayan kişisel değişiklikler oturum belleğinde
bekletilir. Not düzenleme/silme, yer imi, ayarlar ve iki konum bu kapsamdadır.
Normal okumalar/hydrate, dışa aktarma, varsayılan birleştirme ve geri yükleme
öncesi kurtarma kopyası bekleyen değişiklikleri de görür. Sonraki başarılı
alan yazımı tüm bekleyen alanları birlikte kaydeder; başarılı geri yükleme
bunları ancak kanonik yazım tamamlandıktan sonra temizler.

Yedekleme ve geri yükleme ayrı, hata bildiren bir anlık görüntü okuması
kullanır. Ana kayıt veya gereken eski not anahtarı okunamıyorsa işlem durur:
boş dosya/başarı mesajı üretilmez, geri yükleme yazım/hydrate yapmaz. Bozuk
JSON, geçersiz koleksiyon/kayıt ve desteklenmeyen şema da sessizce kısmi
yedeğe dönüşmez. Gerçekten bulunmayan anahtar boş kurulum sayılır; v1/v2
geçişi ve v3'ün eski notları yeniden diriltmeme kuralı korunur. Normal alan
yazımı da okuma hatasında varsayılanlarla mevcut kaydı ezmez.

Bu mekanizma bellek içidir; depolama kotasını artırmaz. Başarılı kalıcı yazım
veya dosyaya aktarım olmadan uygulamayı kapatmak/yenilemek bekleyen
değişiklikleri kaybettirebilir. Çoklu sekmede eşzamanlı düzenleme için yeni
bir uzlaştırma protokolü bu düzeltmenin kapsamına alınmadı.

Web/Electron'da Blob indirmesi; native'de uygulamanın cache klasöründen
dosya paylaşımı kullanılır. Bir günden eski geçici paylaşım dosyaları yalnız
bu özelliğe ait `reading-backups` klasöründen temizlenir; alıcı dosyayı
gecikmeli okuyabileceği için yeni dosya hemen silinmez. Uygulama cache'i
kalıcı yedek sayılmaz. Uygulama dışındaki paylaşım hedefini kullanıcı seçer.
Native akış [Capacitor 8 Filesystem](https://capacitorjs.com/docs/v8/apis/filesystem)
ve [Share](https://capacitorjs.com/docs/v8/apis/share) ile yapılandırıldı;
iOS'ta FileTimestamp/C617.1 privacy manifesti kaynaklara eklendi.

## Doğrulama ve sınırlar

- Temiz `npm ci --no-audit`: başarılı. Var olan lockfile paketleri değişmedi;
  Filesystem, Share ve bunların Synapse bağımlılığı eklendi. Paket sürümü
  yükseltilmedi; lockfile kök sürümü mevcut `1.0.9` ile hizalandı.
- `npm run test:run`: **32 dosya / 301 test**, hepsi başarılı. Son güvenlik
  düzeltmesine 31 regresyon senaryosu eklendi; ilk altı arayüz senaryosu
  düzeltme öncesi hataları yakaladı.
- `npm run build`, `npx cap sync` ve iOS plist/proje sözdizimi kontrolü başarılı.
- Mevcut 15 veri JSON'u güncel main ile bayt düzeyinde aynı; Bakara'nın
  286 Arapça ve 286 Türkçe kaydı ayrıca birebir karşılaştırıldı.
- Tarayıcıda üretim derlemesinden gerçek dosya indirme/seçme, yazmayan
  önizleme, sonradan eklenen notun korunması, birleştirme, onaylı değiştirme,
  bozuk/desteklenmeyen dosya reddi ve kurtarma dosyası indirimi kontrol edildi.
- Son güvenlik kontrolünde gerçek tarayıcıya kota ve `SecurityError` hataları
  enjekte edildi: diskte eski not varken indirilen JSON güncel düzenlemeyi
  içerdi. Başarısız geri yükleme belleği/ana kaydı korudu; yeniden denemede
  boş dosyayla birleştirme ve kurtarma JSON'u düzenlemeyi korudu. Okuma
  hatasında dışa aktarma dosya üretmedi; birleştir/değiştir sıfır yazımla
  durdu ve önceki kurtarma kopyasını da değiştirmedi.
- 45'teki sabit işaret korunurken otomatik konum 47'ye ilerledi. Ara kaydırma
  olaylarıyla konumun 46'ya dönmesi yeniden üretildi, düzeltildi ve testlendi.
- Üretim önizlemesinde ayet adresinin doğrudan açılması ve yenilenmesi geçti.
  320 px ekranda merkez (%125 kök yazı ölçeği dahil) ve 48/28 px okuyucuda
  yatay taşma yok. Urduca merkez/yedek diyaloğu RTL, native Back olayının
  diyaloğu kapatması kontrol edildi. 390 px mobil ve 1280 px tablet
  görünümleri incelendi; bunlar native cihaz testi değildir.

Native paylaşım davranışı testlerde mock ile doğrulandı; **fiziksel Android/
iOS cihazı, native arşiv veya mağaza yayını yapılmadı**. Cihazda Files/Dosyalar
hedefine gerçek paylaşım ve geri seçme, döndürme ve arka plan ses kontrolü
sürüm kapısı olarak ayrıca yapılmalıdır. Mevcut geliştirme zinciri uyarıları
ve büyük veri chunk uyarıları bu paketin kapsamı dışında kalır.
