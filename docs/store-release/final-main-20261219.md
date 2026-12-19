# Telefon / tablet mağaza gönderimi — 19 Aralık 2026

- Kaynak: güncel main `42e04537772cfa257d8e402951fa42559c681753` (PR #28 ve #29 birleştirilmiş).
- Huawei PR #24 açık, taslak ve değişmeden korundu; saat özellikleri dahil değil.
- Sürüm: Android **1.0.10 (10)**, iOS **1.0.10 (27)**.
- Canlı kayıt: Google Play en yüksek kod 9; Apple en yüksek yüklenen build 19. Apple'ın eski **1.0.10 (16)** paketi Pending Developer Release durumunda, yayımlanmadı; bu paket son Mushaf düzeltmelerini içermiyor.

## Doğrulama

- 56 test dosyası / **676 test** başarılı; web derlemesi geçti.
- Başlangıç main'i `2390c154` ile 28 veri dosyası ve özgün Amiri fontu bayt düzeyinde aynı; 114 sure / 6236 ayet yapısal kontrolü geçti. İçeriksel doğruluk iddiası yok.
- iPad build 26 öncesi/sonrası mevcut yerel kanıtlarda `kuran-app-data` ve `quran-app-language` birebir aynı. Bu tur yeni fiziksel cihaz kurulumu yapılmadı.
- Dağıtım IPA'sı imzalı; üretim bundle kimliği `com.arfhause.kuran.multilang`, sürüm/build 1.0.10 (27). Yerel imzasız arşivden, mevcut dağıtım sertifikası/profili ile imzalı IPA dışa aktarıldı; doğrulama IPA üzerinde yapıldı.
- Android AAB güncel yükleme sertifikasıyla doğrulandı (SHA1 `1E:80:46:07:D9:B3:FA:CA:68:96:2B:ED:7C:99:DC:29:BC:DE:BC:44`).
- Her iki paketteki **775 web dosyası** güncel dist ile eşleşiyor.
- IPA SHA256: `6648159094aeba6b7c5cbdc8c832883528e122f18f9a481939d38d236d5bc579`.
- AAB SHA256: `25e8fb6bfae2353520332d81effdded8838e757bf5e9d9c71608a3f21804fbb8`.

## Gönderim durumu

- **Google Play:** Üretim 1.0.10 (10), mevcut hedef ülkeler ve %100 dağıtım korunarak gönderildi. Dokuz dilde mevcut sürüm notları kullanıldı. Arayüz “1 değişiklik incelemeye gönderildi” onayını verdi; durum “İncelenmekte olan değişiklikler”, otomatik hızlı kontroller sürüyor. Onay veya yayınlandığı iddia edilmez. R8 kapalı olduğundan eksik deobfuscation dosyası uyarısı engelleyici değil; telefon/tablet cihaz desteğinde kayıp yok.
- **App Store:** Yeni imzalı paket yerelde hazır. Kullanıcının Xcode girişini bildirmesinden sonra yükleme yeniden denendi; `Failed to Use Accounts` hatası sürdü. Hesap yenileme izniyle deneme de aynı hatayı verdi. Xcode → Apple Accounts penceresinde hâlâ “Sign in to your Apple Account.” ve Continue/Cancel düğmeleri olan giriş formu görüldü; parola veya doğrulama kodu okunmadı. Tarayıcı girişi açık. Yeni build seçimini açmak için eski onaylı build 16'nın yayın bekleyişi iptal edildi; sürüm durumu **Developer Rejected** (geliştiricinin iptali, Apple reddi değil), canlı 1.0.9 değişmedi. Yeni build henüz yüklenmedi/seçilmedi/gönderilmedi.
- Var olan dokuz dil / 72 Apple mağaza görseli önceki gönderimden korunuyor; bu tur yeni görsel yüklenmedi. Tüm içerik haklarına ilişkin bağımsız doğrulama yapılmış sayılmaz; önceki sahip beyanı değiştirilmedi.

Hiçbir anahtar, profil, eski paket, kullanıcı kaydı veya metin silinmedi. İmzalama bilgileri depoya eklenmedi.
