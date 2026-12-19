import type { LanguageCode } from '../context/LanguageContext';

// Interface copy only. Quran, translation and transliteration data stay separate.
const messages = {
    back: { tr: 'Geri', en: 'Back', de: 'Zurück', fr: 'Retour', zh: '返回', ar: 'رجوع', id: 'Kembali', ur: 'واپس', bn: 'ফিরে যান' },
    language: { tr: 'Dil', en: 'Language', de: 'Sprache', fr: 'Langue', zh: '语言', ar: 'اللغة', id: 'Bahasa', ur: 'زبان', bn: 'ভাষা' },
    readingMode: { tr: 'Okuma modu', en: 'Reading mode', de: 'Lesemodus', fr: 'Mode de lecture', zh: '阅读模式', ar: 'وضع القراءة', id: 'Mode baca', ur: 'مطالعے کا انداز', bn: 'পড়ার ধরন' },
    normalHint: { tr: 'Ayet ayet metin ve meal', en: 'Text and translation, verse by verse', de: 'Text und Übersetzung, Vers für Vers', fr: 'Texte et traduction, verset par verset', zh: '逐节显示经文和译文', ar: 'النص والترجمة آية بآية', id: 'Teks dan terjemahan, ayat demi ayat', ur: 'آیت بہ آیت متن اور ترجمہ', bn: 'আয়াত অনুযায়ী পাঠ ও অনুবাদ' },
    mushafHint: { tr: 'Mushaf sayfa görselleri', en: 'Mushaf page images', de: 'Mushaf-Seitenbilder', fr: 'Images des pages du Mushaf', zh: '穆沙夫页面图像', ar: 'صور صفحات المصحف', id: 'Gambar halaman mushaf', ur: 'مصحف کے صفحات کی تصاویر', bn: 'মুসহাফের পাতার ছবি' },
    digitalHint: { tr: 'Dijital Mushaf görünümü', en: 'Digital Mushaf view', de: 'Digitale Mushaf-Ansicht', fr: 'Vue numérique du Mushaf', zh: '数字穆沙夫视图', ar: 'عرض المصحف الرقمي', id: 'Tampilan mushaf digital', ur: 'ڈیجیٹل مصحف کا منظر', bn: 'ডিজিটাল মুসহাফ দৃশ্য' },
    confirmDeleteNote: { tr: 'Bu notu silmek istediğinizden emin misiniz?', en: 'Are you sure you want to delete this note?', de: 'Möchtest du diese Notiz wirklich löschen?', fr: 'Voulez-vous vraiment supprimer cette note ?', zh: '确定要删除此笔记吗？', ar: 'هل تريد حذف هذه الملاحظة؟', id: 'Yakin ingin menghapus catatan ini?', ur: 'کیا آپ یہ نوٹ حذف کرنا چاہتے ہیں؟', bn: 'আপনি কি এই নোটটি মুছতে চান?' },
    notePlaceholder: { tr: 'Bu ayet hakkında notunuzu yazın...', en: 'Write your note about this verse…', de: 'Schreibe deine Notiz zu diesem Vers…', fr: 'Écrivez votre note sur ce verset…', zh: '写下关于此节的笔记…', ar: 'اكتب ملاحظتك حول هذه الآية…', id: 'Tulis catatan tentang ayat ini…', ur: 'اس آیت کے بارے میں اپنا نوٹ لکھیں…', bn: 'এই আয়াত সম্পর্কে আপনার নোট লিখুন…' },
    contact: { tr: 'İletişim', en: 'Contact', de: 'Kontakt', fr: 'Contact', zh: '联系', ar: 'تواصل معنا', id: 'Kontak', ur: 'رابطہ', bn: 'যোগাযোগ' },
    privacy: { tr: 'Gizlilik Politikası', en: 'Privacy policy', de: 'Datenschutz', fr: 'Confidentialité', zh: '隐私政策', ar: 'سياسة الخصوصية', id: 'Kebijakan privasi', ur: 'رازداری کی پالیسی', bn: 'গোপনীয়তা নীতি' },
    brandBy: { tr: 'Bir ARFHAUSE markasıdır', en: 'An ARFHAUSE app', de: 'Eine App von ARFHAUSE', fr: 'Une application ARFHAUSE', zh: 'ARFHAUSE 应用', ar: 'تطبيق من ARFHAUSE', id: 'Aplikasi ARFHAUSE', ur: 'ARFHAUSE کی ایپ', bn: 'ARFHAUSE-এর অ্যাপ' },
    recitersAvailable: { tr: 'kâri mevcut', en: 'reciters available', de: 'Rezitatoren verfügbar', fr: 'récitateurs disponibles', zh: '位诵读者可选', ar: 'من القراء متاحون', id: 'qari tersedia', ur: 'قاری دستیاب ہیں', bn: 'জন তিলাওয়াতকারী উপলব্ধ' },
    replayIntro: { tr: 'Tanıtımı tekrar göster', en: 'Show introduction again', de: 'Einführung erneut anzeigen', fr: 'Revoir la présentation', zh: '再次查看介绍', ar: 'عرض المقدمة مجددًا', id: 'Tampilkan pengantar lagi', ur: 'تعارف دوبارہ دکھائیں', bn: 'পরিচিতি আবার দেখুন' },
    version: { tr: 'Sürüm', en: 'Version', de: 'Version', fr: 'Version', zh: '版本', ar: 'الإصدار', id: 'Versi', ur: 'ورژن', bn: 'সংস্করণ' },
    juz: { tr: 'Cüz', en: 'Juz', de: 'Dschuz', fr: 'Juz', zh: '卷', ar: 'جزء', id: 'Juz', ur: 'پارہ', bn: 'পারা' },
    hizb: { tr: 'Hizb', en: 'Hizb', de: 'Hizb', fr: 'Hizb', zh: '希兹布', ar: 'حزب', id: 'Hizb', ur: 'حزب', bn: 'হিযব' },
    surahsInJuz: { tr: 'Bu cüzdeki sureler:', en: 'Surahs in this juz:', de: 'Suren in diesem Dschuz:', fr: 'Sourates dans ce juz :', zh: '本卷中的章：', ar: 'السور في هذا الجزء:', id: 'Surah dalam juz ini:', ur: 'اس پارے کی سورتیں:', bn: 'এই পারার সূরাগুলো:' },
    readJuz: { tr: 'Cüzü oku', en: 'Read juz', de: 'Dschuz lesen', fr: 'Lire le juz', zh: '阅读本卷', ar: 'قراءة الجزء', id: 'Baca juz', ur: 'پارہ پڑھیں', bn: 'পারা পড়ুন' },
    mekki: { tr: 'Mekki', en: 'Meccan', de: 'Mekkanisch', fr: 'Mecquoise', zh: '麦加', ar: 'مكية', id: 'Makkiyah', ur: 'مکی', bn: 'মাক্কী' },
    medeni: { tr: 'Medeni', en: 'Medinan', de: 'Medinensisch', fr: 'Médinoise', zh: '麦地那', ar: 'مدنية', id: 'Madaniyah', ur: 'مدنی', bn: 'মাদানী' },
    surah: { tr: 'Sure', en: 'Surah', de: 'Sure', fr: 'Sourate', zh: '章', ar: 'سورة', id: 'Surah', ur: 'سورہ', bn: 'সূরা' },
    quickJump: { tr: 'Hızlı geçiş', en: 'Quick jump', de: 'Schnellzugriff', fr: 'Accès rapide', zh: '快速跳转', ar: 'انتقال سريع', id: 'Lompat cepat', ur: 'فوری رسائی', bn: 'দ্রুত যান' },
    selectMushaf: { tr: 'Mushaf seçin', en: 'Select Mushaf', de: 'Mushaf auswählen', fr: 'Choisir un Mushaf', zh: '选择穆沙夫', ar: 'اختر المصحف', id: 'Pilih mushaf', ur: 'مصحف منتخب کریں', bn: 'মুসহাফ বেছে নিন' },
    juzAboutTitle: { tr: 'Cüz Nedir?', en: 'What is a juz?', de: 'Was ist ein Dschuz?', fr: 'Qu’est-ce qu’un juz ?', zh: '什么是卷？', ar: 'ما هو الجزء؟', id: 'Apa itu juz?', ur: 'پارہ کیا ہے؟', bn: 'পারা কী?' },
    juzAbout: {
        tr: "Kur'an-ı Kerim 30 eşit parçaya (cüz) bölünmüştür. Her cüz yaklaşık 20 sayfa içerir ve 2 hizbe ayrılır. Ramazan ayında her gün bir cüz okuyarak bir ayda Kur'an hatmi tamamlanabilir.",
        en: 'The Quran is divided into 30 equal parts (juz). Each juz contains about 20 pages and is divided into 2 hizb. Reading one juz daily during Ramadan allows a complete reading in one month.',
        de: 'Der Koran ist in 30 gleich große Teile (Dschuz) unterteilt. Jeder Dschuz umfasst etwa 20 Seiten und zwei Hizb. Mit einem Dschuz täglich im Ramadan kann die gesamte Lesung in einem Monat abgeschlossen werden.',
        fr: 'Le Coran est divisé en 30 parties égales (juz). Chaque juz comporte environ 20 pages et deux hizb. Lire un juz par jour pendant le Ramadan permet une lecture complète en un mois.',
        zh: '古兰经分为30个等份（卷）。每卷约20页，分为两个希兹布。斋月期间每天阅读一卷，可以在一个月内读完。',
        ar: 'القرآن الكريم مقسّم إلى 30 جزءًا متساويًا. يحتوي كل جزء على نحو 20 صفحة وينقسم إلى حزبين. تتيح قراءة جزء كل يوم في رمضان إتمام الختمة في شهر.',
        id: 'Al-Quran terbagi menjadi 30 bagian yang sama (juz). Setiap juz berisi sekitar 20 halaman dan dibagi menjadi 2 hizb. Membaca satu juz setiap hari selama Ramadan memungkinkan khatam dalam satu bulan.',
        ur: 'قرآن کریم 30 برابر حصوں (پاروں) میں تقسیم ہے۔ ہر پارے میں تقریباً 20 صفحات اور 2 حزب ہوتے ہیں۔ رمضان میں روزانہ ایک پارہ پڑھ کر ایک ماہ میں ختم کیا جا سکتا ہے۔',
        bn: 'কুরআন ৩০টি সমান অংশে (পারা) বিভক্ত। প্রতিটি পারায় প্রায় ২০ পৃষ্ঠা এবং ২টি হিযব রয়েছে। রমজানে প্রতিদিন এক পারা পড়ে এক মাসে খতম করা যায়।',
    },
    revelationAboutTitle: { tr: 'Nüzul Tertibi Nedir?', en: 'What is revelation order?', de: 'Was ist die Offenbarungsreihenfolge?', fr: 'Qu’est-ce que l’ordre de révélation ?', zh: '什么是启示顺序？', ar: 'ما هو ترتيب النزول؟', id: 'Apa itu urutan wahyu?', ur: 'ترتیب نزول کیا ہے؟', bn: 'নাজিলের ক্রম কী?' },
    revelationAbout: {
        tr: "Nüzul tertibi, Kur'an-ı Kerim surelerinin Hz. Muhammed'e (s.a.v.) iniş sırasına göre dizilişidir. İlk inen sure Alak suresidir. Mekki sureler Hicret'ten önce, Medeni sureler ise Hicret'ten sonra inmiştir.",
        en: 'Revelation order arranges the surahs by the order in which they were revealed to Prophet Muhammad (peace be upon him). The first was Al-Alaq. Meccan surahs were revealed before the Hijrah; Medinan surahs after it.',
        de: 'Die Offenbarungsreihenfolge ordnet die Suren nach ihrer Offenbarung an den Propheten Muhammad (Friede sei mit ihm). Die erste war Al-Alaq. Mekkanische Suren wurden vor der Hidschra offenbart, medinensische danach.',
        fr: 'L’ordre de révélation classe les sourates selon leur révélation au prophète Muhammad (paix sur lui). La première fut Al-Alaq. Les sourates mecquoises ont été révélées avant l’Hégire, et les médinoises après.',
        zh: '启示顺序按照各章降示给先知穆罕默德（愿主赐他平安）的先后排列。最先降示的是血块章。麦加章降示于迁徙之前，麦地那章降示于迁徙之后。',
        ar: 'ترتيب النزول هو ترتيب سور القرآن الكريم حسب نزولها على النبي محمد صلى الله عليه وسلم. أول سورة نزلت هي العلق. نزلت السور المكية قبل الهجرة، والمدنية بعدها.',
        id: 'Urutan wahyu menyusun surah berdasarkan urutan diturunkannya kepada Nabi Muhammad (saw.). Surah pertama adalah Al-Alaq. Surah Makkiyah diturunkan sebelum Hijrah, sedangkan Madaniyah sesudahnya.',
        ur: 'ترتیب نزول قرآن کی سورتوں کو حضرت محمد صلی اللہ علیہ وسلم پر نازل ہونے کی ترتیب میں رکھتی ہے۔ پہلی سورت العلق ہے۔ مکی سورتیں ہجرت سے پہلے اور مدنی سورتیں ہجرت کے بعد نازل ہوئیں۔',
        bn: 'নাজিলের ক্রমে সূরাগুলো নবী মুহাম্মদ (সা.)-এর ওপর অবতীর্ণ হওয়ার ক্রমে সাজানো হয়। প্রথম সূরা আলাক। মাক্কী সূরা হিজরতের আগে এবং মাদানী সূরা হিজরতের পরে নাজিল হয়েছে।',
    },
    install: { tr: 'Kur', en: 'Install', de: 'Installieren', fr: 'Installer', zh: '安装', ar: 'تثبيت', id: 'Pasang', ur: 'انسٹال کریں', bn: 'ইনস্টল করুন' },
    installApp: { tr: 'Uygulamayı kur', en: 'Install app', de: 'App installieren', fr: 'Installer l’application', zh: '安装应用', ar: 'تثبيت التطبيق', id: 'Pasang aplikasi', ur: 'ایپ انسٹال کریں', bn: 'অ্যাপ ইনস্টল করুন' },
    installHint: { tr: 'Cihazına kur ve çevrimdışı kullan', en: 'Install on your device for offline use', de: 'Für die Offline-Nutzung auf deinem Gerät installieren', fr: 'Installez-la pour une utilisation hors ligne', zh: '安装到设备以便离线使用', ar: 'ثبّته على جهازك للاستخدام دون اتصال', id: 'Pasang di perangkat untuk penggunaan offline', ur: 'آف لائن استعمال کے لیے اپنے آلے پر انسٹال کریں', bn: 'অফলাইনে ব্যবহারের জন্য ডিভাইসে ইনস্টল করুন' },
    safariShare: { tr: 'Safari’de Paylaş düğmesine dokun.', en: 'In Safari, tap Share.', de: 'Tippe in Safari auf Teilen.', fr: 'Dans Safari, touchez Partager.', zh: '在 Safari 中点按“分享”。', ar: 'في Safari، اضغط على مشاركة.', id: 'Di Safari, ketuk Bagikan.', ur: 'Safari میں شیئر پر ٹیپ کریں۔', bn: 'Safari-তে শেয়ার চাপুন।' },
    addHome: { tr: 'Ana Ekrana Ekle seçeneğini seç.', en: 'Choose Add to Home Screen.', de: 'Wähle Zum Home-Bildschirm.', fr: 'Choisissez Sur l’écran d’accueil.', zh: '选择“添加到主屏幕”。', ar: 'اختر إضافة إلى الشاشة الرئيسية.', id: 'Pilih Tambah ke Layar Utama.', ur: 'ہوم اسکرین میں شامل کریں منتخب کریں۔', bn: 'হোম স্ক্রিনে যোগ করুন বেছে নিন।' },
    tapAdd: { tr: 'Ekle düğmesine dokun.', en: 'Tap Add.', de: 'Tippe auf Hinzufügen.', fr: 'Touchez Ajouter.', zh: '点按“添加”。', ar: 'اضغط على إضافة.', id: 'Ketuk Tambah.', ur: 'شامل کریں پر ٹیپ کریں۔', bn: 'যোগ করুন চাপুন।' },
    installNote: { tr: 'Uygulama ana ekranına eklenir ve tam ekran açılır.', en: 'The app is added to your home screen and opens full screen.', de: 'Die App wird zum Home-Bildschirm hinzugefügt und im Vollbild geöffnet.', fr: 'L’application est ajoutée à l’écran d’accueil et s’ouvre en plein écran.', zh: '应用将添加到主屏幕并全屏打开。', ar: 'يُضاف التطبيق إلى الشاشة الرئيسية ويفتح بملء الشاشة.', id: 'Aplikasi ditambahkan ke layar utama dan terbuka dalam layar penuh.', ur: 'ایپ ہوم اسکرین میں شامل ہو کر پوری اسکرین پر کھلتی ہے۔', bn: 'অ্যাপ হোম স্ক্রিনে যুক্ত হবে এবং পূর্ণ পর্দায় খুলবে।' },
    updateAvailable: { tr: 'Yeni sürüm mevcut!', en: 'An update is available!', de: 'Ein Update ist verfügbar!', fr: 'Une mise à jour est disponible !', zh: '有可用更新！', ar: 'يتوفر تحديث جديد!', id: 'Pembaruan tersedia!', ur: 'نئی اپ ڈیٹ دستیاب ہے!', bn: 'নতুন আপডেট পাওয়া যাচ্ছে!' },
    update: { tr: 'Güncelle', en: 'Update', de: 'Aktualisieren', fr: 'Mettre à jour', zh: '更新', ar: 'تحديث', id: 'Perbarui', ur: 'اپ ڈیٹ کریں', bn: 'আপডেট করুন' },
    offline: { tr: 'Çevrimdışı mod', en: 'Offline mode', de: 'Offline-Modus', fr: 'Mode hors ligne', zh: '离线模式', ar: 'وضع عدم الاتصال', id: 'Mode offline', ur: 'آف لائن موڈ', bn: 'অফলাইন মোড' },
    online: { tr: 'Bağlantı kuruldu', en: 'Connection restored', de: 'Verbindung wiederhergestellt', fr: 'Connexion rétablie', zh: '连接已恢复', ar: 'تمت استعادة الاتصال', id: 'Koneksi pulih', ur: 'رابطہ بحال ہوگیا', bn: 'সংযোগ ফিরে এসেছে' },
    selectVerse: { tr: 'Görüntülemek için bir ayet seçin', en: 'Select a verse to view', de: 'Wähle einen Vers zum Anzeigen', fr: 'Sélectionnez un verset à afficher', zh: '选择一节以查看', ar: 'اختر آية لعرضها', id: 'Pilih ayat untuk ditampilkan', ur: 'دیکھنے کے لیے آیت منتخب کریں', bn: 'দেখতে একটি আয়াত বেছে নিন' },
    selectTafsir: { tr: 'Tefsir kaynağı seçin', en: 'Select a tafsir source', de: 'Tafsir-Quelle auswählen', fr: 'Choisir une source de tafsir', zh: '选择经注来源', ar: 'اختر مصدر التفسير', id: 'Pilih sumber tafsir', ur: 'تفسیر کا ماخذ منتخب کریں', bn: 'তাফসিরের উৎস বেছে নিন' },
    unavailable: { tr: 'Bu içerik şu anda kullanılamıyor.', en: 'This content is not currently available.', de: 'Dieser Inhalt ist derzeit nicht verfügbar.', fr: 'Ce contenu n’est pas disponible actuellement.', zh: '此内容目前不可用。', ar: 'هذا المحتوى غير متاح حاليًا.', id: 'Konten ini belum tersedia saat ini.', ur: 'یہ مواد فی الحال دستیاب نہیں ہے۔', bn: 'এই বিষয়বস্তু বর্তমানে পাওয়া যাচ্ছে না।' },
    expand: { tr: 'Genişlet', en: 'Expand', de: 'Erweitern', fr: 'Développer', zh: '展开', ar: 'توسيع', id: 'Perluas', ur: 'پھیلائیں', bn: 'বিস্তৃত করুন' },
    collapse: { tr: 'Daralt', en: 'Collapse', de: 'Einklappen', fr: 'Réduire', zh: '收起', ar: 'طي', id: 'Ciutkan', ur: 'سمیٹیں', bn: 'সংকুচিত করুন' },
} satisfies Record<string, Record<LanguageCode, string>>;

export function getAppUiStrings(language: LanguageCode) {
    return Object.fromEntries(Object.entries(messages).map(([key, value]) => [key, value[language]])) as {
        [Key in keyof typeof messages]: string;
    };
}

const locales: Record<LanguageCode, string> = { tr: 'tr-TR', en: 'en-GB', de: 'de-DE', fr: 'fr-FR', zh: 'zh-CN', ar: 'ar', id: 'id-ID', ur: 'ur', bn: 'bn' };

export function formatNoteDate(timestamp: number, language: LanguageCode, now = Date.now()): string {
    if (!Number.isFinite(timestamp) || Math.abs(timestamp) > 8640000000000000) return '';
    const days = Math.max(0, Math.floor((now - timestamp) / 86400000));
    if (days < 30) {
        const relative = new Intl.RelativeTimeFormat(locales[language], { numeric: 'auto' });
        return days < 7 ? relative.format(-days, 'day') : relative.format(-Math.floor(days / 7), 'week');
    }
    return new Intl.DateTimeFormat(locales[language]).format(timestamp);
}
