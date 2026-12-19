import type { LanguageCode } from '../context/LanguageContext';

// Interface text only. Recitation names and verse numbers come from the
// existing corpus/audio state; no Quran or translation text is duplicated.
const strings: Record<LanguageCode, { on: string; off: string; position: string }> = {
    tr: { on: 'Takip açık', off: 'Takip kapalı', position: 'Ses konumu' },
    en: { on: 'Following on', off: 'Following off', position: 'Audio position' },
    de: { on: 'Folgen an', off: 'Folgen aus', position: 'Audioposition' },
    fr: { on: 'Suivi activé', off: 'Suivi désactivé', position: 'Position audio' },
    zh: { on: '跟随已开启', off: '跟随已关闭', position: '音频位置' },
    ar: { on: 'المتابعة مفعّلة', off: 'المتابعة متوقفة', position: 'موضع التلاوة' },
    id: { on: 'Ikuti aktif', off: 'Ikuti nonaktif', position: 'Posisi audio' },
    ur: { on: 'پیروی فعال ہے', off: 'پیروی بند ہے', position: 'تلاوت کا مقام' },
    bn: { on: 'অনুসরণ চালু', off: 'অনুসরণ বন্ধ', position: 'অডিওর অবস্থান' },
};

export function getAudioFollowStrings(language: LanguageCode) {
    return strings[language];
}
