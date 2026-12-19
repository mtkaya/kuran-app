import type { LanguageCode } from '../context/LanguageContext';

interface MushafAudioStrings {
    title: string;
    choose: string;
    surah: string;
    ayah: string;
    unavailable: string;
    explanation: string;
}

const strings: Record<LanguageCode, MushafAudioStrings> = {
    tr: {
        title: 'Dinlenecek sure ve ayeti seç', choose: 'Sure / ayet seç', surah: 'Sure', ayah: 'Ayet',
        unavailable: 'Bu Mushaf için otomatik sayfa takibi henüz doğrulanmadı.',
        explanation: 'Görsellerin sayfa indeksi ses verisiyle eşleşmediği için başlangıç ayetini kendin seç. Ses, seçtiğin ayetten itibaren ilerler; sayfalar otomatik çevrilmez.',
    },
    en: {
        title: 'Choose the surah and verse to listen to', choose: 'Choose surah / verse', surah: 'Surah', ayah: 'Verse',
        unavailable: 'Automatic page following has not yet been verified for this Mushaf.',
        explanation: 'The image page index does not match the audio data. Choose the starting verse yourself. Audio continues from that verse; pages do not turn automatically.',
    },
    de: {
        title: 'Sure und Vers zum Anhören wählen', choose: 'Sure / Vers wählen', surah: 'Sure', ayah: 'Vers',
        unavailable: 'Der automatische Seitenwechsel ist für diesen Mushaf noch nicht verifiziert.',
        explanation: 'Der Seitenindex der Bilder stimmt nicht mit den Audiodaten überein. Wähle den Startvers selbst. Die Wiedergabe läuft ab diesem Vers weiter; die Seiten wechseln nicht automatisch.',
    },
    fr: {
        title: 'Choisir la sourate et le verset à écouter', choose: 'Choisir sourate / verset', surah: 'Sourate', ayah: 'Verset',
        unavailable: 'Le suivi automatique des pages n’est pas encore vérifié pour ce Mushaf.',
        explanation: 'L’index des pages illustrées ne correspond pas aux données audio. Choisissez le verset de départ. La lecture continue à partir de ce verset, sans tourner les pages automatiquement.',
    },
    zh: {
        title: '选择要收听的章和节', choose: '选择章和节', surah: '章', ayah: '节',
        unavailable: '此版本的自动翻页功能尚未完成核验。',
        explanation: '图片页码索引与音频数据不一致，请自行选择起始经文。音频将从所选经文继续播放，但不会自动翻页。',
    },
    ar: {
        title: 'اختر السورة والآية للاستماع', choose: 'اختيار السورة والآية', surah: 'السورة', ayah: 'الآية',
        unavailable: 'لم يتم التحقق بعد من متابعة الصفحات تلقائيًا لهذا المصحف.',
        explanation: 'فهرس صفحات الصور لا يطابق بيانات الصوت. اختر آية البداية بنفسك. تستمر التلاوة من الآية المختارة دون تقليب الصفحات تلقائيًا.',
    },
    id: {
        title: 'Pilih surah dan ayat untuk didengarkan', choose: 'Pilih surah / ayat', surah: 'Surah', ayah: 'Ayat',
        unavailable: 'Perpindahan halaman otomatis untuk mushaf ini belum diverifikasi.',
        explanation: 'Indeks halaman gambar tidak sesuai dengan data audio. Pilih sendiri ayat awal. Audio berlanjut dari ayat tersebut tanpa membalik halaman secara otomatis.',
    },
    ur: {
        title: 'سننے کے لیے سورت اور آیت منتخب کریں', choose: 'سورت / آیت منتخب کریں', surah: 'سورت', ayah: 'آیت',
        unavailable: 'اس مصحف کے لیے خودکار صفحہ بدلنے کی تصدیق ابھی نہیں ہوئی۔',
        explanation: 'تصویری صفحات کا اشاریہ آڈیو ڈیٹا سے مطابقت نہیں رکھتا۔ ابتدائی آیت خود منتخب کریں۔ تلاوت منتخب آیت سے جاری رہے گی، مگر صفحات خودکار طور پر نہیں بدلیں گے۔',
    },
    bn: {
        title: 'শোনার জন্য সূরা ও আয়াত বেছে নিন', choose: 'সূরা / আয়াত বাছুন', surah: 'সূরা', ayah: 'আয়াত',
        unavailable: 'এই মুসহাফে স্বয়ংক্রিয় পৃষ্ঠা অনুসরণ এখনও যাচাই করা হয়নি।',
        explanation: 'ছবির পৃষ্ঠার সূচির সঙ্গে অডিওর তথ্য মেলে না। শুরুর আয়াত নিজে বেছে নিন। সেই আয়াত থেকে তিলাওয়াত চলবে, তবে পৃষ্ঠা স্বয়ংক্রিয়ভাবে বদলাবে না।',
    },
};

export function getMushafAudioStrings(language: LanguageCode): MushafAudioStrings {
    return strings[language];
}
