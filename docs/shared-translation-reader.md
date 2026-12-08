# Mobil/tablet okuyucu ve ortak mealler

Bu değişiklik yalnızca normal okuma görünümünü yeniler. Mushaf ve dijital
Mushaf düzenleri, depolama şeması, mevcut tema/yazı boyutu tercihleri ve
Ayarlar'daki kaynak/lisans atfı korunur. Koyu temada gece mavisi; açık temada
aynı paletin açık, yüksek kontrastlı karşılığı kullanılır.

## Metin güvenliği ve kapsam

- Mevcut Arapça, meal, tefsir ve okunuş JSON dosyalarına dokunulmaz.
- `src/data/sharedTranslationRanges.json` yalnızca edisyon, dil, ayet
  aralığı, kaynak bağlantısı ve SHA-256 tutar; yeni dini metin içermez.
- 37 aralık için **açık kaynak aralık etiketi** ve paketteki mealin birebir
  eşleşmesi kontrol edildi. Bu bir içeriksel doğruluk iddiası değildir.
- Türkçe `tr.diyanet` dışındaki diller birleştirilmez. Metni aynı olan her
  ayet de birleştirilmez; örneğin Bakara 65–66 liste dışında kalır.
- Bir aralığın tüm üyeleri bulunmazsa, sure/yerel/global indeksleri ardışık
  değilse veya meal metinleri boş/farklıysa bütün üyeler ayrı gösterilir.
  Noktalama, boşluk, hareke veya Unicode normalizasyonu yapılmaz.

### Kaynak ayrımı

32 aralığın açık etiketi, [Tanzil edisyon değişiklik günlüğünün](https://tanzil.net/trans/log/tr.diyanet/2)
değişiklik öncesi tarafında bulunuyor. Beş ek aralık (20:25–35, 26:124–135,
37:45–47, 113:1–5, 114:1–6), manifestte bağlantısı verilen Kuran ve Meali
sayfalarındaki **Diyanet İşleri (Eski) Meali** bölümünde açıkça etiketleniyor.
Bu beş bağlantı ikincil kaynaktır; resmî Diyanet sayfası diye sunulmaz.
Metin ayrıca [Tanzil tr.diyanet indirmesiyle](https://tanzil.net/trans/tr.diyanet)
birebir karşılaştırıldı. Yeni Diyanet veya Kur'an Yolu edisyonuna geçiş yoktur.

Kaynak HTML/indirme özetleri inceleme anını kayıt altına alır. Canlı kaynak
değişirse test beklentisi sessizce yenilenmez; kaynak tekrar incelenmelidir.
Okuma sırasında bu kaynaklara istek atılmaz: çevrimdışı paket kullanılır.

Kaynak kontrolünü dosya değiştirmeden tekrar çalıştırmak için (internet gerekir):

```bash
node scripts/verify-shared-translation-ranges.mjs
```

8 Aralık 2026 sonucu: 37 açıkça etiketlenmiş aralık doğrulandı; mevcut 6.236
Türkçe mealin tamamı bu Tanzil edisyonuyla birebir eşleşti. Bu betik kaynak
etiketlerini yeniden çözümler; yalnızca komşu metinlerin eşitliğine bakmaz.

## Etkileşim kuralları

- Her ayet kendi `#ayah-{globalId}` hedefini, numarasını ve ham Arapça metnini
  korur. Ayet aralığı bir ayet kimliğine dönüştürülmez.
- Ses, not ve yer imi seçilen **tek ayete** bağlıdır. Kopyalama/paylaşım,
  ortak mealin tüm Arapça üyelerini ve doğru aralık referansını içerir.
- Kart paylaşımı metin eksiltmez; tüm içerik sığana kadar yeniden yerleşir.
  Çok uzun aralıkların kare kartında yazı daha küçük olabilir.
- İşaretle mevcut yer imi sistemidir; otomatik konum değildir. Eski elle
  kaydedilmiş Mushaf işareti otomatik kaydırmayla ezilmez. Bu paket yeni bir
  `readingMarker` şeması veya kişisel okuma merkezi getirmez.
- Kompakt çubuk normal okuyucudaki tek alt kontrol grubudur. Gelişmiş ses,
  not, kart ve tefsir işlemleri Diğer menüsündedir. Küresel oynatıcı diğer
  sayfalarda çalışmaya devam eder.
- Geniş yatay tablette 210 px içindekiler sütunu bulunur. Dikey/nar ekranda
  çekmeceye dönüşür; ekran/yazı boyutu değiştiğinde seçili ayet korunur.

## Doğrulama

Temiz `npm ci --no-audit`, `npm run test:run` (**23 dosya / 199 test**) ve
`npm run build` başarılı. 65 yeni regresyon testi; kaynak hash'leri, 6.236
ayetin kayıpsız sırası, eksik/uyuşmayan grup, farklı dil, ayrı ayet işlemleri,
ilk/son ayet, odak/Escape, ses takibi ve döndürme senaryolarını kapsar.
Kart testleri 37 aralığı üç çıktı formatında kontrol eder.

Chromium'da 390×884 mobil, 768×1024 dikey tablet, 1280×1024 yatay tablet,
320×740 en büyük yazı (48/28 px) ve Urduca RTL kontrol edildi. 320 px'de yatay
taşma yok, alt hedefler yaklaşık 59×61 px; tablette çubuk yan sütunun altında
değil okuma sütununun altında. Urduca Arapça/meal DOM metinleri kaynakla
birebir, Türkçe dışı gruplama yok. Fiziksel Android/iOS cihazı, native arşiv ve
mağaza yayını bu doğrulamanın parçası değildir.

Derleme başarısız değil; mevcut büyük veri chunk'ları, eski Browserslist
verisi ve Vitest/esbuild deprecation uyarıları devam ediyor. Bağımlılık veya
lockfile değişikliği yapılmadı.
