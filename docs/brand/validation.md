# Doğrulama — 10 Aralık 2026

Taban: `1c3b496288cda75a0f334c44fbfcd4baf14552e3` (`origin/main`). Ayrı dal: `codex/modern-emblem-brand`.

## Çalıştırılan kontroller

- `npm ci`: başarılı. Bağımlılık/lockfile değiştirilmedi; bu paket audit giderimi içermez.
- Değişiklik öncesi `npm run test:run`: 34 dosya / 336 test geçti.
- Son `npm run build`: başarılı. Önceden var olan büyük dil/veri parçası uyarıları sürüyor.
- Son `npm run test:run`: 37 dosya / 365 test geçti (29 yeni kontrol).
- `npm run brand:assets`: mevcut araçlarla web/PWA/iOS/Android/Electron görselleri üretildi. Gerçek cihazda kurulum yapılmadı.
- `npm run brand:stores`: 9 dil × 4 = 36 tam boy çıktı. 18 kaynak ekran alımında sayfa hatası, kaynak HTTP hatası veya yatay taşma saptanmadı; hedef Arapça ve meal DOM metni mevcut JSON ile birebir aynı.
- Çıktı SHA-256 özetleri, RGB PNG/şeffaflık durumu ve gerçek piksel boyutları regresyon testine alındı.
- Tarayıcıda 320, 768, 1366 px: logo yüklendi, açılış kapandı, yatay taşma olmadı. Yeni sürüm sorgulu logo yüklenmesi ayrıca doğrulandı.
- Türkçe/LTR ve Arapça/RTL tablet kapakları, 9 dil toplu kapak görünümü görsel olarak incelendi. Bu inceleme anadil çeviri onayı değildir.
- `node scripts/verify-brand-scope.mjs origin/main`: 28 içerik/veri dosyası byte düzeyinde aynı. `src/storage`, `src/store`, Capacitor yapılandırması ve native bundle/proje yapılandırmasında değişiklik yok.
- `git diff --check`: temiz.

## Yapılmayanlar / yayın kapıları

- Fiziksel iPhone, iPad veya Android üzerinde bu yeni paket test edilmedi; imzalı release derlemesi alınmadı.
- 9 dilin yeni tanıtım cümleleri anadil editörünce doğrulanmadı. Mevcut uygulamanın sure adları/çevirileri aynen korunur; tüm eski arayüzün yeniden yerelleştirildiği iddia edilmez.
- Önceki çalışma ağacındaki iPad UIScene açılış düzeltmesi bu PR'a karıştırılmadı; mağaza sürümü hazırlığında ayrı olarak ele alınmalıdır.
- Mağazaya yükleme, `main`e birleştirme veya PR #24 üzerinde değişiklik yapılmadı.
