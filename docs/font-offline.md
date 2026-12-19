# CDN font 404 düzeltmesi ve çevrimdışı font

Dal: `codex/fix-cdn-font-fallback`. Başlangıç: güncel `main` / `1c3b496`
(PR #21 sonrası). Kur'an, meal, tefsir ve okunuş metinleri değiştirilmedi.

## Sorun ve çözüm

`src/index.css` içindeki KFGQPC font tanımı iki jsDelivr URL'sine gidiyordu.
Her iki adres de 9 Aralık kontrolünde HTTP 404 döndü. Ayarlar bu fontu bir
seçenek/önizleme olarak da sunduğu için hata yalnız okuma ekranıyla sınırlı
değildi.

- Ölü `@font-face` tanımı ve çalışmayan seçenek kaldırıldı. Yeni bir uzaktan
  font adresi veya yeni font dosyası eklenmedi; yeni lisans/karakter eşleme
  varsayımı yapılmadı. Amiri, KFGQPC adı altında sunulmaz.
- `KFGQPC Uthmanic Script Hafs` kayıtları çizim sırasında açıkça paketli
  **Amiri Quran** ailesine çözülür. Ayarlar gerçek kullanılan fontu seçili
  gösterir ve durumu dokuz dilde açıklar. Sırf ekran açıldı diye yerel kayıt
  veya yedek dosyası yeniden yazılmaz; kullanıcı seçerse tercih kaydedilir.
- Diğer yedi seçenek korunur. Google Fonts'taki isteğe bağlı stiller ağ
  olmadan kullanılamayabilir; her yığında paketli Amiri Quran yedeği kalır.
- Mevcut `public/fonts/amiri-quran.woff2` değiştirilmedi: 45.688 bayt,
  SHA-256 `9b208435b7ed5f5000b3b17396604194cb8af08bf955662142f42b00db0d5639`.
  CSS'nin Arapça Unicode aralığı, `font-display: swap` ve yerel kaynak yolu
  korunur. Üretim CSS'si fontu `../fonts/amiri-quran.woff2` ile çözer; bu
  yol Electron'un `file:` paketlemesi için de göreli kalır.

## Çevrimdışı strateji

Service worker başarılı kurulumdan önce fontu ayrı `kuran-fonts-v1` önbelleğine
alır. Böylece fontun önceden okuyucuda kullanılmış olması gerekmez. Font
cache-first sunulur; aynı-kaynak ve yalnız bu dosyaya özgüdür. Ses, Mushaf
sayfası, HTML/veri ve diğer CDN kaynaklarının stratejileri değiştirilmez.
Mevcut statik/dinamik/ses cache adları ve içeriği korunur.

Kurulum isteği ve CSS font isteği farklı `Origin` başlıkları taşıyabildiği
için `Vary: Origin` tek fontun eşleşmesini kaçırabiliyordu. Yalnız bu sabit
aynı-kaynak dosyanın cache eşleşmesinde `ignoreVary` kullanılır; sorgu/URL ve
diğer kaynakların eşleştirmesi gevşetilmez. Hata yanıtı font olarak cache'e
yazılmaz. Cache okuma/yazma hatası çevrim içi font yanıtını engellemez.

Font baytları gelecekte değişirse `FONT_CACHE` sürümü de değiştirilmelidir.
Tarayıcının cache'i silmesi/boşaltması veya kurulumun kota/ağ nedeniyle
tamamlanmaması için çevrimdışı garanti verilmez. Genel SW güncelleme akışı
bu paket kapsamında yeniden tasarlanmadı.

## Doğrulama

- Temiz `npm ci --no-audit`; **36 dosya / 371 test**, `npm run build`,
  `npx cap sync` ve iOS plist/proje sözdizimi kontrolü başarılı.
- 35 yeni regresyon senaryosu: ölü URL yasağı, eski tercih çözümleme ve
  yazmayan ayarlar, tüm seçenekler/diller, açık/koyu tema, font ön yükleme,
  cache koruma, çevrimdışı hit, HTTP/cache hataları, `Origin` farkı ve paketli
  platform protokolleri. Üç hata senaryosu önce başarısız olup sonra geçti.
- Üretim Chromium'da yeni font cache'i olmadan kurulum doğrulandı. HTTP ve
  dış font cache'leri temizlenip ağ kesildi; okuyucu yeniden açıldı, yerel
  font 200/45.688 bayt döndü. Önbelleksiz kontrol isteği 503 döndü. Tarayıcı
  Arapça glifler için Amiri Quran kullanımını raporladı. Ayet kartı çevrimdışı
  1080×1080 üretildi ve canvas çıktısının dolu olduğu kontrol edildi.
- Çevrim içi ayarlar kontrolünde ölü font isteği veya 404 gözlenmedi; sunulan
  yerel fontun SHA-256'sı paketli dosyayla aynıydı. Mevcut 15 veri JSON'u ve
  font baytları main ile birebir aynı; Bakara 286'şar Arapça/Türkçe kayıt,
  toplam 114 sure / 6236 ayet yapısal olarak doğrulandı.
- 390 px mobil ve 1280 px tablette açık/koyu tema görselleri kontrol edildi;
  tema değişiminde okuyucudaki ayet dizeleri birebir korundu. Fiziksel Android/
  iOS cihazı, native arşiv, paketlenmiş Electron veya mağaza yayını yapılmadı.
