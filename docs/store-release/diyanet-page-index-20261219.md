# Diyanet görsel Mushaf: doğrulanmış sayfa–ayet indeksi

> Son cihaz kontrolü: (23) açıldı ve açılış sonrası kayıtlar korundu;
> Dinle sırasında iki sayfalı görünürlük hatası bulundu. Düzeltme ve (24)
> paketinin bağlantı durumu için [son rapor](ipad-spread-visibility-20261219.md).

19 Aralık 2026 · PR #29 takip paketi · PR #24 taslak ve değişmeden kaldı.
Main'e birleştirme ve mağazaya yükleme yapılmadı.

## Kaynak ve doğrulamanın sınırı

Birincil kaynak [Diyanet Kur’an Platformu](https://kuran.diyanet.gov.tr/kuran).
Resmî okuyucunun **0–604 arasındaki 605 sayfasının tamamı**, normal okuma
arayüzünde açılarak gösterilen `data-ayrac-sayfa` ve `data-ayet-loc`
sayısal adresleri kontrol edildi. Metin, meal, ses veya font aktarılmadı.
Kayıtlı dizin yalnız `[sayfa, ilk sure, ilk ayet, son sure, son ayet, adet]`
alanlarından oluşur: [`src/utils/diyanetPageIndex.json`](../../src/utils/diyanetPageIndex.json).

- Sayfaların içindeki adresler sıralı ve tekrarsızdır; sayfalar arası
  başlangıç/bitişler ardışıktır. **114 sure / 6236 ayet** eksiksiz kapsanır.
- Yerel görsellerde `page-001.webp` ön sayfadır. Resmî sayfa 0, mevcut
  `page-002.webp`; resmî sayfa 604, mevcut `page-606.webp` dosyasına karşılık gelir.
- **535** dosyanın basılı sayfa numarası yerel OCR ile okundu. OCR'ın
  çözemediği **68** numaralı altbilgi görsel olarak kontrol edildi ve dosya
  numarası eksi 2 ile eşleşti. Numara içermeyen iki süslü açılış sayfasının
  yapısal sure/ayet sınırları ayrıca görüntülendi. OCR metni uygulamaya alınmadı.
- Yereldeki **616 görselin tamamı** değişmezlik özetiyle sabitlendi; eşlemeye
  yalnız 2–606 aralığı alınır. Diğer dosyalar silinmez veya yeniden adlandırılmaz.
- Bu doğrulama **yapısal indeks doğrulamasıdır**; Arapça metnin, mealin veya
  tilavetin içeriksel doğruluğu iddiası değildir. Görsellerdeki metin değiştirilmedi.

Özetler, kaynak ve elle kontrol edilen dosya numaraları:
[doğrulama kaydı](diyanet-page-index-20261219.json).

## Uygulama davranışı ve kayıt uyumluluğu

- Diyanet ses başlangıcı ve otomatik sayfa takibi artık bu ayrı indeksle
  çalışır. Örneğin 2:16 → 2:17 geçişinde mevcut görsel 4 → 5 açılır.
  Medine için kendi korpus sayfa alanları kullanılır; tahmini interpolasyon yoktur.
- Dinle/Duraklat ile takip bağımsızdır. Elle sayfa çevirme takibi durdurur;
  kullanıcı yeniden etkinleştirebilir. Sure/ayet seçerek başlatma seçeneği kalır.
- Kayıtlı `page` değerleri **görsel dosya adresi** olarak aynen korunur.
  Eski sabit işaretlerin dosyası, koordinatları ve kimliği yeniden yazılmaz.
  Ekrandaki dosya sayacı basılı sayfa numarasıyla aynı kavram değildir.
- Aynı kayıtlı görsel yeniden açıldığında eski otomatik konum metadatası da
  zorla düzeltilmez. Kullanıcı sayfa değiştirince yeni konum doğru indeksle kaydedilir.
- Önceki 604 sınırında dışarıda kalan dosyalar 605 ve 606 gezilebilir;
  yedekleme ve bağlantı sınırları yalnız açık Diyanet görsel modu için 606'ya
  genişler. Dijital/Medine sınırı 604 kalır. Kayıt şeması değişmedi.
- Kapağın ses ayeti yoktur; ayet gibi yorumlanmaz. Son sayfa tabletin yatay
  görünümünde iki kez çizilmez. Sure/cüz gezintisi aynı indeksle çözülür;
  gecikmeli gezinme callback'i kaldırıldı.

## Testler

- **54 dosya / 646 test** başarılı; TypeScript ve üretim web derlemesi başarılı.
  Her 6236 adres için Diyanet görseli ve Medine sayfası kontrol edilir.
- Eski kayıtları bayt düzeyinde koruma, sabit koordinatlar, son sayfa
  yedekleme/geri okuma, bağlantı sınırları, sure/cüz gezintisi, kapak, yatay
  son sayfa, son sayfada Mushaf türü değiştirme ve 2:16 → 2:17 ses sınırı
  regresyon testleriyle korunur.
- **12** tarayıcı senaryosu: 9 dil, mobil/tablet, açık/koyu; takip etkin,
  sure/ayet seçimi çalışır, kişisel örnek kayıtlar değişmez ve yatay taşma yoktur.
- Canlı CDN sesinde 2:16'dan 2:17'ye doğal bitiş olayıyla geçildi; süre
  sonuna test amaçlı ileri sarıldı. Görsel 4 → 5 izledi. Takip kapatılıp
  elle sayfa çevrildiğinde ses sayfayı geri çekmedi; Duraklat başarılı.
  Bu test fiziksel iPad hoparlöründen ses duyulduğu yerine geçmez.
- Main'e göre **28 kaynak veri dosyası ve özgün Amiri fontu** bayt düzeyinde
  aynı; ayet/meal/okunuş değişmedi. Görsel kümesi özeti de aynıdır.

## iPad test paketi

**Quran iPad Test 1.0.10 (23)** aynı uygulama kimliğiyle, kaldırılmadan
yüklendi; ara paket (22) yerine son paket (23)'tür. Son pakete, Diyanet'in son
görselinden Medine'ye geçerken sayfa sınırını koruyan ek kontrol dahil edildi.
Üretim uygulamasına dokunulmadı. Son paket için geliştirme imzası ve **775**
paketlenmiş web dosyasının güncel dist ile eşliği doğrulandı.

Güncelleme öncesi WebKit kayıtları özel yerel klasöre kopyalandı.
Kurulum sonrasında `kuran-app-data` ve `quran-app-language` önceki kopyayla
**bayt düzeyinde aynı**. Hiçbir kayıt geri yazılmadı. Açılış kontrolü iPad
kilitli olduğu için beklemede; cihaz içi ses/takip görünürlüğü henüz kullanıcı
tarafından teyit edilmedi.

Bu değişiklik önceki Android AAB veya App Store build (16) içine kendiliğinden
girmez; bu tur mağaza paketi yüklenmedi. Huawei PR #24 taslak kalır.
