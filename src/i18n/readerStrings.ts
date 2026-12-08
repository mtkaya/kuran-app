import { LanguageCode } from '../context/LanguageContext';

interface ReaderStrings {
    previous: string; next: string; listen: string; mark: string; marked: string;
    more: string; contents: string; controls: string; sharedMeal: string;
    lastBookmark: string; noBookmark: string; stopAudio: string; copyFailed: string;
}

const strings: Record<LanguageCode, ReaderStrings> = {
    tr: { previous: 'Önceki', next: 'Sonraki', listen: 'Dinle', mark: 'İşaretle', marked: 'İşaretli', more: 'Diğer', contents: 'İçindekiler', controls: 'Okuyucu kontrolleri', sharedMeal: 'ortak meali', lastBookmark: 'Son yer imi', noBookmark: 'Henüz yer imi yok', stopAudio: 'Sesi durdur', copyFailed: 'Kopyalama başarısız' },
    en: { previous: 'Previous', next: 'Next', listen: 'Listen', mark: 'Bookmark', marked: 'Bookmarked', more: 'More', contents: 'Contents', controls: 'Reader controls', sharedMeal: 'shared translation', lastBookmark: 'Latest bookmark', noBookmark: 'No bookmarks yet', stopAudio: 'Stop audio', copyFailed: 'Copy failed' },
    de: { previous: 'Zurück', next: 'Weiter', listen: 'Anhören', mark: 'Merken', marked: 'Gemerkt', more: 'Mehr', contents: 'Inhalt', controls: 'Lesesteuerung', sharedMeal: 'gemeinsame Übersetzung', lastBookmark: 'Letztes Lesezeichen', noBookmark: 'Noch keine Lesezeichen', stopAudio: 'Audio stoppen', copyFailed: 'Kopieren fehlgeschlagen' },
    fr: { previous: 'Précédent', next: 'Suivant', listen: 'Écouter', mark: 'Marquer', marked: 'Marqué', more: 'Plus', contents: 'Sommaire', controls: 'Commandes de lecture', sharedMeal: 'traduction commune', lastBookmark: 'Dernier signet', noBookmark: 'Aucun signet', stopAudio: 'Arrêter le son', copyFailed: 'Échec de la copie' },
    zh: { previous: '上一节', next: '下一节', listen: '收听', mark: '书签', marked: '已收藏', more: '更多', contents: '目录', controls: '阅读控制', sharedMeal: '共用译文', lastBookmark: '最近书签', noBookmark: '暂无书签', stopAudio: '停止音频', copyFailed: '复制失败' },
    ar: { previous: 'السابق', next: 'التالي', listen: 'استماع', mark: 'حفظ', marked: 'محفوظ', more: 'المزيد', contents: 'الفهرس', controls: 'أدوات القراءة', sharedMeal: 'ترجمة مشتركة', lastBookmark: 'آخر علامة', noBookmark: 'لا توجد علامات', stopAudio: 'إيقاف الصوت', copyFailed: 'تعذر النسخ' },
    id: { previous: 'Sebelumnya', next: 'Berikutnya', listen: 'Dengarkan', mark: 'Tandai', marked: 'Ditandai', more: 'Lainnya', contents: 'Daftar isi', controls: 'Kontrol pembaca', sharedMeal: 'terjemahan bersama', lastBookmark: 'Penanda terbaru', noBookmark: 'Belum ada penanda', stopAudio: 'Hentikan audio', copyFailed: 'Gagal menyalin' },
    ur: { previous: 'پچھلی', next: 'اگلی', listen: 'سنیں', mark: 'نشان لگائیں', marked: 'نشان زد', more: 'مزید', contents: 'فہرست', controls: 'مطالعے کے کنٹرول', sharedMeal: 'مشترکہ ترجمہ', lastBookmark: 'آخری بُک مارک', noBookmark: 'کوئی بُک مارک نہیں', stopAudio: 'آواز بند کریں', copyFailed: 'نقل نہیں ہو سکی' },
    bn: { previous: 'পূর্ববর্তী', next: 'পরবর্তী', listen: 'শুনুন', mark: 'চিহ্ন দিন', marked: 'চিহ্নিত', more: 'আরও', contents: 'সূচি', controls: 'পাঠ নিয়ন্ত্রণ', sharedMeal: 'যৌথ অনুবাদ', lastBookmark: 'সর্বশেষ বুকমার্ক', noBookmark: 'এখনও বুকমার্ক নেই', stopAudio: 'অডিও বন্ধ করুন', copyFailed: 'কপি করা যায়নি' },
};

export function getReaderStrings(language: LanguageCode): ReaderStrings {
    return strings[language];
}
