# Görünür kaydetme durumu ve yeniden deneme

Dal: `codex/unsaved-changes-warning`. Başlangıç: güncel `main` / `a768a71`
(PR #20 sonrası). Şema sürümü, kalıcı anahtarlar ve metin verileri değişmez.

## Kullanıcı davranışı

- Başarısız kişisel veri yazımından sonra üstte kaybolmayan bir uyarı
  gösterilir. Değişikliklerin yalnızca oturum belleğinde olduğu ve kapatma/
  yenileme öncesi yeniden kaydetme veya dosyaya yedekleme gerektiği açıklanır.
- **Yeniden kaydet** yalnızca bekleyen alanları güncel kalıcı kayıtla birleştirir.
  Ana kayıt okunamıyorsa, bozuksa veya sürümü desteklenmiyorsa elle yeniden
  deneme hiçbir kişisel alanı varsayılanlarla ezmez. Normal kayıt kurtarması
  PR #20'nin alan bazlı eski davranışını korur.
- Tek bir anahtar hâlâ başarısızsa uyarı kalır. Başarısız denemede ayrıca
  açıklama gösterilir; başarı mesajı verilmez. Başarılı kalıcı kayıttan sonra
  altı saniyelik, kapatılabilir bir başarı bildirimi gösterilir.
- Sonraki normal alan yazımı bekleyen değişiklikleri gerçekten kaydederse
  uyarı da kalkar. Dosyaya dışa aktarma bunu yapmaz: dosya yedeği ile cihaz
  depolamasının yazılabilir olması farklı durumlardır.
- Kayıt başarısızken normal okuyucu "not kaydedildi" toast'ı üretmez;
  okuma merkezindeki otomatik kayıt etiketi de gizlenir. Seçilen işaret veya
  not oturumda kullanılabilir kalır; görünür olması kalıcılık iddiası değildir.
- Dil tercihi de izlenir. Başlangıçta yalnız tercih okunur; sırf uygulama
  açıldı diye gereksiz yazım/yanlış hata üretilmez. Kaydedilemeyen dil,
  sağlayıcı yeniden bağlansa bile oturumda korunur ve aynı düğmeyle yeniden
  denenir. Ana veri ve dil kısmi başarıda ayrı ayrı takip edilir.

## Arayüz ve erişilebilirlik

Gece mavisi/açık tema değişkenleri korunur; uyarı simge, metin ve çerçeveyle
ayırt edilir. Yeniden deneme en az 44 px yüksekliktedir. Global uyarı ekran
okuyucuya duyurulur ve kapatılamaz; başarı bildirimi nazikçe duyurulur.
Dokuz arayüz dili eksiksizdir; Arapça ve Urduca RTL'dir.

Üst bildirim yüksekliği ölçülür; normal okuyucunun ayet alanı buna göre
daralır, kompakt alt çubuk ekran dışına itilmez. Büyük yazı/döndürmede yeniden
ölçülür. Modal odak tuzakları dışarıdaki düğmeye erişimi kısıtladığından
ayarlar, not, okuyucu ve yedek pencerelerinde ayrıca yerel yeniden deneme
vardır. Not penceresi dar/yatay ekranlarda kaydırılabilir.

Destekleyen tarayıcılarda bekleyen değişiklik varken `beforeunload` uyarısı
istenir. Uyarı metnini tarayıcı seçer ve etkileşim şartı koyabilir. Uygulama
içi SPA gezinmesi engellenmez. Dinleyici/ölçüm gözlemcileri ve başarı zamanlayıcısı
kapanışta temizlenir; okunmakta olan dini metne dokunulmaz.

## Doğrulama

- Temiz `npm ci --no-audit`, **34 dosya / 336 test**, `npm run build` başarılı.
- 35 yeni senaryo: tüm kişisel alanlarda kota hatası, son düzenleme/silme,
  okuma hatası/bozulma, kısmi dil/ana veri kaydı, abonelik temizliği, yeniden
  deneme, rota değişimi, kapatma uyarısı, zamanlayıcı, dokuz dil/RTL, sağlayıcı
  yeniden bağlanması ve yanlış başarı bildirimlerinin bastırılması.
- Üretim Chromium'da gerçek not düzenlemesi, başarısız/başarılı yeniden deneme,
  dosyaya yedeklemeden sonra uyarının kalması, modal içi yeniden deneme,
  390 px mobil, 320 px/%125 kök yazı, 1280 px tablet ve Urduca ayarlar kontrolü.
- 15 mevcut veri JSON'u main ile bayt düzeyinde aynı; Arapça/Türkçe 114 sure,
  6236 ayet ve Bakara'nın 286'şar kaydı yapısal olarak kontrol edildi.

Depolama kotası artırılmaz ve dosyalar otomatik olarak dışarı yüklenmez.
Başarılı kalıcı yazım/dosya yedeği olmadan zorla kapatma veya işletim sistemi
sonlandırması bellekteki değişiklikleri silebilir. Native geri tuşu/çıkış,
paketlenmiş Electron ve fiziksel Android/iOS cihazı bu geliştirmede çalıştırılmadı.
Çoklu sekmede eşzamanlı düzenleme için yeni bir uzlaştırma protokolü eklenmedi.
