import type { LanguageCode } from '../context/LanguageContext';

interface PersistenceStrings {
    title: string;
    hint: string;
    retry: string;
    retryFailed: string;
    saved: string;
    close: string;
}

const strings: Record<LanguageCode, PersistenceStrings> = {
    tr: {
        title: 'Değişikliklerin bu cihaza kaydedilemedi.',
        hint: 'Yalnızca bu oturumda tutuluyor. Kapatmadan veya yenilemeden önce yeniden kaydet ya da dosyaya yedekle.',
        retry: 'Yeniden kaydet',
        retryFailed: 'Yeniden kaydetme başarısız. Değişikliklerin hâlâ yalnızca bu oturumda.',
        saved: 'Bekleyen değişikliklerin bu cihaza kaydedildi.',
        close: 'Kapat',
    },
    en: {
        title: 'Your changes could not be saved on this device.',
        hint: 'They are kept only for this session. Retry saving or export a backup before closing or reloading.',
        retry: 'Retry saving',
        retryFailed: 'Saving failed again. Your changes are still only in this session.',
        saved: 'Your pending changes have been saved on this device.',
        close: 'Close',
    },
    de: {
        title: 'Deine Änderungen konnten nicht auf diesem Gerät gespeichert werden.',
        hint: 'Sie bleiben nur in dieser Sitzung erhalten. Speichere erneut oder exportiere ein Backup, bevor du die App schließt oder neu lädst.',
        retry: 'Erneut speichern',
        retryFailed: 'Das Speichern ist erneut fehlgeschlagen. Deine Änderungen sind weiterhin nur in dieser Sitzung vorhanden.',
        saved: 'Deine ausstehenden Änderungen wurden auf diesem Gerät gespeichert.',
        close: 'Schließen',
    },
    fr: {
        title: 'Tes modifications n’ont pas pu être enregistrées sur cet appareil.',
        hint: 'Elles restent uniquement dans cette session. Réessaie ou exporte une sauvegarde avant de fermer ou de recharger.',
        retry: 'Réessayer d’enregistrer',
        retryFailed: 'L’enregistrement a encore échoué. Tes modifications restent uniquement dans cette session.',
        saved: 'Tes modifications en attente ont été enregistrées sur cet appareil.',
        close: 'Fermer',
    },
    zh: {
        title: '更改未能保存到此设备。',
        hint: '更改仅保留在本次会话中。关闭或刷新前，请重试保存或导出备份。',
        retry: '重试保存',
        retryFailed: '保存再次失败。更改仍仅保留在本次会话中。',
        saved: '待保存的更改已保存到此设备。',
        close: '关闭',
    },
    ar: {
        title: 'تعذر حفظ تغييراتك على هذا الجهاز.',
        hint: 'تُحفظ في هذه الجلسة فقط. أعد محاولة الحفظ أو صدّر نسخة احتياطية قبل الإغلاق أو إعادة التحميل.',
        retry: 'إعادة محاولة الحفظ',
        retryFailed: 'فشل الحفظ مجددًا. لا تزال تغييراتك في هذه الجلسة فقط.',
        saved: 'تم حفظ تغييراتك المعلقة على هذا الجهاز.',
        close: 'إغلاق',
    },
    id: {
        title: 'Perubahanmu tidak dapat disimpan di perangkat ini.',
        hint: 'Perubahan hanya tersimpan selama sesi ini. Coba simpan lagi atau ekspor cadangan sebelum menutup atau memuat ulang.',
        retry: 'Coba simpan lagi',
        retryFailed: 'Penyimpanan gagal lagi. Perubahanmu masih hanya tersimpan dalam sesi ini.',
        saved: 'Perubahan yang tertunda telah disimpan di perangkat ini.',
        close: 'Tutup',
    },
    ur: {
        title: 'آپ کی تبدیلیاں اس آلے پر محفوظ نہیں ہو سکیں۔',
        hint: 'یہ صرف اس سیشن میں موجود ہیں۔ بند یا دوبارہ لوڈ کرنے سے پہلے پھر محفوظ کریں یا بیک اپ فائل بنائیں۔',
        retry: 'دوبارہ محفوظ کریں',
        retryFailed: 'دوبارہ محفوظ کرنا ناکام رہا۔ تبدیلیاں اب بھی صرف اس سیشن میں ہیں۔',
        saved: 'آپ کی زیر التوا تبدیلیاں اس آلے پر محفوظ ہو گئیں۔',
        close: 'بند کریں',
    },
    bn: {
        title: 'আপনার পরিবর্তনগুলো এই ডিভাইসে সংরক্ষণ করা যায়নি।',
        hint: 'এগুলো শুধু এই সেশনে আছে। বন্ধ বা রিলোড করার আগে আবার সংরক্ষণ করুন অথবা ব্যাকআপ ফাইল তৈরি করুন।',
        retry: 'আবার সংরক্ষণ করুন',
        retryFailed: 'আবার সংরক্ষণ করা যায়নি। পরিবর্তনগুলো এখনও শুধু এই সেশনে আছে।',
        saved: 'আপনার অপেক্ষমাণ পরিবর্তনগুলো এই ডিভাইসে সংরক্ষিত হয়েছে।',
        close: 'বন্ধ করুন',
    },
};

export function getPersistenceStrings(language: LanguageCode): PersistenceStrings {
    return strings[language];
}
