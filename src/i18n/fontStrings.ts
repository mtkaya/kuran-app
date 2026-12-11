import type { LanguageCode } from '../context/LanguageContext';

const legacyFallback: Record<LanguageCode, string> = {
    tr: 'Önceki Mushaf yazı tipi kullanılamıyor. Metinler paketli Amiri Quran ile gösteriliyor; kayıtlı tercihin değiştirilmedi.',
    en: 'The previous Mushaf font is unavailable. Text is shown with bundled Amiri Quran; your saved preference has not been changed.',
    de: 'Die bisherige Mushaf-Schrift ist nicht verfügbar. Texte werden mit der mitgelieferten Schrift Amiri Quran angezeigt; deine gespeicherte Auswahl bleibt unverändert.',
    fr: 'L’ancienne police Mushaf est indisponible. Les textes utilisent la police intégrée Amiri Quran ; ta préférence enregistrée n’a pas été modifiée.',
    zh: '原 Mushaf 字体不可用。文本使用内置的 Amiri Quran 显示；已保存的偏好未被更改。',
    ar: 'الخط السابق للمصحف غير متاح. تُعرض النصوص بخط Amiri Quran المضمّن؛ لم يتغير اختيارك المحفوظ.',
    id: 'Font Mushaf sebelumnya tidak tersedia. Teks ditampilkan dengan Amiri Quran bawaan; preferensi yang tersimpan tidak diubah.',
    ur: 'پچھلا مصحف فونٹ دستیاب نہیں۔ متن شامل شدہ Amiri Quran میں دکھایا جا رہا ہے؛ آپ کی محفوظ ترجیح تبدیل نہیں کی گئی۔',
    bn: 'আগের মুসহাফ ফন্টটি উপলব্ধ নয়। অন্তর্ভুক্ত Amiri Quran ফন্টে লেখা দেখানো হচ্ছে; আপনার সংরক্ষিত পছন্দ বদলানো হয়নি।',
};

export function getLegacyFontNotice(language: LanguageCode): string {
    return legacyFallback[language];
}
