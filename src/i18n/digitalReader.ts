import type { LanguageCode } from '../context/LanguageContext';

interface DigitalReaderStrings {
    previousPage: string; nextPage: string; navigate: string; go: string;
    invalidPage: string; zoomIn: string; zoomOut: string; resetZoom: string;
}
const strings: Record<LanguageCode, DigitalReaderStrings> = {
    tr: { previousPage: 'Önceki sayfa', nextPage: 'Sonraki sayfa', navigate: 'Sayfaya git', go: 'Git', invalidPage: '1–604 arasında tam bir sayfa numarası gir.', zoomIn: 'Yakınlaştır', zoomOut: 'Uzaklaştır', resetZoom: 'Yakınlaştırmayı sıfırla' },
    en: { previousPage: 'Previous page', nextPage: 'Next page', navigate: 'Go to page', go: 'Go', invalidPage: 'Enter a whole page number from 1 to 604.', zoomIn: 'Zoom in', zoomOut: 'Zoom out', resetZoom: 'Reset zoom' },
    de: { previousPage: 'Vorherige Seite', nextPage: 'Nächste Seite', navigate: 'Zur Seite', go: 'Öffnen', invalidPage: 'Gib eine ganze Seitenzahl von 1 bis 604 ein.', zoomIn: 'Vergrößern', zoomOut: 'Verkleinern', resetZoom: 'Zoom zurücksetzen' },
    fr: { previousPage: 'Page précédente', nextPage: 'Page suivante', navigate: 'Aller à la page', go: 'Aller', invalidPage: 'Saisis un numéro de page entier de 1 à 604.', zoomIn: 'Agrandir', zoomOut: 'Réduire', resetZoom: 'Réinitialiser le zoom' },
    zh: { previousPage: '上一页', nextPage: '下一页', navigate: '跳转页面', go: '前往', invalidPage: '请输入 1 到 604 之间的整数页码。', zoomIn: '放大', zoomOut: '缩小', resetZoom: '重置缩放' },
    ar: { previousPage: 'الصفحة السابقة', nextPage: 'الصفحة التالية', navigate: 'الانتقال إلى صفحة', go: 'انتقال', invalidPage: 'أدخل رقم صفحة صحيحًا من 1 إلى 604.', zoomIn: 'تكبير', zoomOut: 'تصغير', resetZoom: 'إعادة ضبط التكبير' },
    id: { previousPage: 'Halaman sebelumnya', nextPage: 'Halaman berikutnya', navigate: 'Ke halaman', go: 'Buka', invalidPage: 'Masukkan nomor halaman bulat dari 1 sampai 604.', zoomIn: 'Perbesar', zoomOut: 'Perkecil', resetZoom: 'Atur ulang zoom' },
    ur: { previousPage: 'پچھلا صفحہ', nextPage: 'اگلا صفحہ', navigate: 'صفحے پر جائیں', go: 'جائیں', invalidPage: '1 سے 604 تک مکمل صفحہ نمبر درج کریں۔', zoomIn: 'بڑا کریں', zoomOut: 'چھوٹا کریں', resetZoom: 'زوم بحال کریں' },
    bn: { previousPage: 'পূর্ববর্তী পৃষ্ঠা', nextPage: 'পরবর্তী পৃষ্ঠা', navigate: 'পৃষ্ঠায় যান', go: 'যান', invalidPage: '1 থেকে 604-এর মধ্যে পূর্ণ পৃষ্ঠা নম্বর লিখুন।', zoomIn: 'বড় করুন', zoomOut: 'ছোট করুন', resetZoom: 'জুম পুনঃস্থাপন' },
};
export const getDigitalReaderStrings = (language: LanguageCode): DigitalReaderStrings => strings[language];
