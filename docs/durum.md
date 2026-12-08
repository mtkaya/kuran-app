---
tags: [proje/kuran, durum]
guncelleme: 2026-12-08
ios: "1.0.9 build 8 — gonderim bekliyor"
android: "1.0.9 versionCode 9 — Google incelemesinde"
---

# Durum

Açık işler ve her platformun hangi aşamada olduğu. Oturum başında okunur, iş
bitince güncellenir. Tekrar eden sürüm çıkarma tuzakları burada değil
[CLAUDE.md](../CLAUDE.md) içinde — orası her birini gerekçesiyle tutuyor,
burası yalnızca "şu an nerede kaldık" sorusunu cevaplıyor.

## Geliştirme — 8 Aralık 2026

İlk güvenilirlik paketi [PR #16](https://github.com/mtkaya/kuran-app/pull/16)
ile `main` dalına birleştirildi (`53fea52`).

- Kişisel notlar mevcut `kuran-app-notes` anahtarından kayıt bazında
  doğrulanıyor; bozuk veri `kuran-app-notes-corrupt` anahtarında yedekleniyor,
  geçerli notlar korunuyor.
- Görsel ve dijital Mushaf'ta **Sesi takip et** kontrolü var. Elle sayfa
  çevirmek takibi durduruyor; duraklatılmış ses okunan sayfayı değiştirmiyor.
- Aramada eski sorgu/dil/filtre istekleri iptal ediliyor; kısa sorgular eski
  sonuçları temizliyor. Türkçe büyük İ ve birleşik Unicode harfleri eşleşiyor.
- Doğrulama: `npm run build` başarılı, `npm run test:run` **17 dosya / 127 test**
  başarılı. Kur'an, meal ve okunuş veri dosyalarında değişiklik yok.

İkinci paket `codex/personal-reading-center` dalında, bu güncel `main`
üzerinden hazırlandı:

- **Gece mavisi okuma merkezi:** otomatik devam kartı, bağımsız sabit işaret,
  kaydedilen ayetler/notlar/yedekleme kısayolları, sure araması, liste/ızgara
  ve okuma modu seçimi. Açık/koyu tema ve Arapça/Urduca RTL desteği var.
- **Depolama v3:** `lastRead` otomatik ilerleme, `readingMarker` kullanıcı
  taşıyana kadar sabit kalan işaret. v1/v2 el işaretleri ve koordinatları
  korunuyor. Eski ayrı not anahtarı bir kez birleştiriliyor; özgün anahtar
  kurtarma için dokunulmadan kalıyor, v3 kaydedildikten sonra silinen notlar
  oradan geri gelmiyor.
- **Dosya yedeği v1:** notlar, ayet yer imleri, iki okuma konumu ve ayarlar
  JSON olarak dışa aktarılıyor. Dosyada Kur'an/meal/okunuş metni yok.
  İçe aktarmada 5 MiB sınırı, alan/sürüm/ayet referansı doğrulaması ve
  önizleme var. Varsayılan birleştirme; değiştirme açık onay, görünüm/dil
  aktarımı ayrı seçim istiyor. Başarısız kayıtta mevcut veriye dokunulmuyor;
  önceki durum `kuran-app-before-restore` anahtarında tek kopya tutuluyor.
- Notlar yedekte **şifresiz düz metin**; uygulama sunucuya yüklemiyor.
  Web/Electron'da indirme, Android/iOS'ta sistem paylaş menüsü kullanılıyor.
  Native paylaşım dosyası cache'te kalıyor; sonraki dışa aktarmada 24 saatten
  eski kopyalar temizleniyor. iOS FileTimestamp gizlilik bildirimi eklendi.
- Mobil kontrolde bulunan not penceresi katman sorunu da giderildi: pencere
  artık animasyonlu ayet kartının dışında açılıyor, işlem düğmeleri okuma
  panelini yanlışlıkla açmıyor.
- Doğrulama: temiz `npm ci`, `npm run build`, **25 dosya / 186 test** başarılı.
  Capacitor Android/iOS eklenti güncellemesi ve iOS plist/proje sözdizimi
  kontrolü başarılı. Fiziksel Android/iOS paylaşım ve dosya seçici kontrolü
  henüz yapılmadı; mağaza yayını/arşiv üretilmedi.

Geriye alma notu: eski sürüm ayrı not anahtarını okuyacağından v3 üzerinde
eklenen notları görmez. Dağıtımı geri almadan önce yeni sürümden dosya yedeği
alınmalı; salt uygulama sürümünü düşürmek veri migrasyonunu geri almaz.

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
