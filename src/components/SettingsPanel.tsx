// Settings Panel Component
import React, { useEffect, useState } from 'react';
import { X, Minus, Plus, Volume2, Type, Palette, Brain, BookOpen, Globe, FileText, Monitor } from 'lucide-react';
import { useSettingsStore } from '../store/settingsStore';
import { useAudioStore } from '../store/audioStore';
import { useLanguage, LanguageCode, LANGUAGES } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import { RECITERS } from '../data/reciterProvider';
import { ARABIC_FONT_OPTIONS, arabicFontStack, digitalArabicFontChoice, resolveArabicFont, UNAVAILABLE_ARABIC_FONT } from '../utils/arabicFont';
import { getLegacyFontNotice } from '../i18n/fontStrings';
import { PersistenceNotice } from './PersistenceNotice';
import { getAppUiStrings } from '../i18n/appUi';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { INTRO_REPLAY_EVENT } from '../utils/intro';
import { version } from '../../package.json';
import { Capacitor } from '@capacitor/core';
import { App as NativeApp, type AppInfo } from '@capacitor/app';

interface SettingsPanelProps {
    isOpen: boolean;
    onClose: () => void;
}

export const SettingsPanel: React.FC<SettingsPanelProps> = ({ isOpen, onClose }) => {
    const {
        theme, setTheme,
        arabicFontSize, setArabicFontSize,
        mealFontSize, setMealFontSize,
        showTransliteration, setShowTransliteration,
        showTajweed, setShowTajweed,
        memorizationMode, setMemorizationMode,
        readingMode, setReadingMode,
        arabicFont: legacyArabicFont, setArabicFont: setLegacyArabicFont,
        digitalArabicFont, setDigitalArabicFont
    } = useSettingsStore();
    const { selectedReciterId, setReciter } = useAudioStore();
    const { currentLanguage, setLanguage } = useLanguage();
    const ui = getUIStrings(currentLanguage);
    const labels = getAppUiStrings(currentLanguage), reading = getReadingCenterStrings(currentLanguage);
    const [nativeInfo, setNativeInfo] = useState<AppInfo | null>(null);
    useEffect(() => {
        if (!isOpen || !Capacitor.isNativePlatform()) return;
        let current = true;
        NativeApp.getInfo().then(info => { if (current) setNativeInfo(info); }).catch(() => {});
        return () => { current = false; };
    }, [isOpen]);
    const isDigitalReader = readingMode !== 'mushaf';
    const rawArabicFont = isDigitalReader ? digitalArabicFont ?? legacyArabicFont : legacyArabicFont;
    const arabicFont = isDigitalReader ? digitalArabicFontChoice(digitalArabicFont, legacyArabicFont) : resolveArabicFont(legacyArabicFont);
    const setArabicFont = isDigitalReader ? setDigitalArabicFont : setLegacyArabicFont;

    if (!isOpen) return null;

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/50 z-40"
                onClick={onClose}
            />

            {/* Panel */}
            <div className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl p-6 shadow-xl max-h-[80vh] overflow-y-auto" dir={currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr'}>
                <div className="flex items-center justify-between mb-6">
                    <h2 className="text-lg font-bold">{ui.settings}</h2>
                    <button
                        onClick={onClose}
                        className="p-2 hover:bg-secondary rounded-full transition-colors"
                        aria-label={ui.close}
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <PersistenceNotice inline />
                {/* Theme Selection */}
                <div className="mb-6">
                    <label className="text-sm font-medium text-muted-foreground mb-3 block">
                        {ui.theme}
                    </label>
                    <div className="flex gap-2">
                        {(['light', 'dark', 'system'] as const).map((t) => (
                            <button
                                key={t}
                                onClick={() => setTheme(t)}
                                className={`flex-1 py-2 px-3 rounded-lg text-sm font-medium transition-colors
                                    ${theme === t
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-secondary hover:bg-secondary/80'
                                    }`}
                            >
                                {t === 'light' ? ui.lightMode : t === 'dark' ? ui.darkMode : ui.systemMode}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Language Selection */}
                <div className="mb-6">
                    <label className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                        <Globe className="w-4 h-4" />
                        {labels.language}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        {LANGUAGES.map((lang) => (
                            <button
                                key={lang.code}
                                onClick={() => setLanguage(lang.code as LanguageCode)}
                                className={`py-2 px-3 rounded-lg text-sm font-medium transition-colors
                                    ${currentLanguage === lang.code
                                        ? 'bg-primary text-primary-foreground'
                                        : 'bg-secondary hover:bg-secondary/80'
                                    }`}
                            >
                                {lang.nativeName}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Transliteration Toggle */}
                <div className="mb-6">
                    <label
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => setShowTransliteration(!showTransliteration)}
                    >
                        <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Type className="w-4 h-4" />
                            {ui.showTransliteration}
                        </span>
                        <div
                            className={`relative w-12 h-6 rounded-full transition-colors ${showTransliteration ? 'bg-primary' : 'bg-secondary'
                                }`}
                        >
                            <span
                                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${showTransliteration ? 'translate-x-6' : ''
                                    }`}
                            />
                        </div>
                    </label>
                    {showTransliteration && (
                        <p className="text-xs text-muted-foreground mt-2 italic">
                            Bismillâhirrahmânirrahîm
                        </p>
                    )}
                </div>

                {/* Tajweed Toggle */}
                <div className="mb-6">
                    <label
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => setShowTajweed(!showTajweed)}
                    >
                        <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Palette className="w-4 h-4" />
                            {ui.showTajweed}
                        </span>
                        <div
                            className={`relative w-12 h-6 rounded-full transition-colors ${showTajweed ? 'bg-primary' : 'bg-secondary'
                                }`}
                        >
                            <span
                                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${showTajweed ? 'translate-x-6' : ''
                                    }`}
                            />
                        </div>
                    </label>
                    {showTajweed && (
                        <p className="text-xs text-muted-foreground mt-2">
                            🔴 Ghunnah &nbsp; 🟢 Ikhfa &nbsp; 🔵 Qalqalah
                        </p>
                    )}
                </div>
                {/* Reading Mode Selection */}
                <div className="mb-6">
                    <label className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        {labels.readingMode}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                        <button
                            onClick={() => setReadingMode('normal')}
                            className={`flex flex-col items-center gap-1 py-3 px-2 rounded-lg text-xs font-medium transition-colors
                                ${readingMode === 'normal'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary hover:bg-secondary/80'
                                }`}
                        >
                            <FileText className="w-5 h-5" />
                            <span>{reading.normal}</span>
                        </button>
                        <button
                            onClick={() => setReadingMode('mushaf')}
                            className={`flex flex-col items-center gap-1 py-3 px-2 rounded-lg text-xs font-medium transition-colors
                                ${readingMode === 'mushaf'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary hover:bg-secondary/80'
                                }`}
                        >
                            <BookOpen className="w-5 h-5" />
                            <span>{reading.mushaf}</span>
                        </button>
                        <button
                            onClick={() => setReadingMode('digital')}
                            className={`flex flex-col items-center gap-1 py-3 px-2 rounded-lg text-xs font-medium transition-colors
                                ${readingMode === 'digital'
                                    ? 'bg-primary text-primary-foreground'
                                    : 'bg-secondary hover:bg-secondary/80'
                                }`}
                        >
                            <Monitor className="w-5 h-5" />
                            <span>{reading.digital}</span>
                        </button>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                        {readingMode === 'normal' && labels.normalHint}
                        {readingMode === 'mushaf' && labels.mushafHint}
                        {readingMode === 'digital' && labels.digitalHint}
                    </p>
                </div>

                {/* Memorization Mode Toggle */}
                <div className="mb-6">
                    <label
                        className="flex items-center justify-between cursor-pointer"
                        onClick={() => setMemorizationMode(!memorizationMode)}
                    >
                        <span className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                            <Brain className="w-4 h-4" />
                            {ui.memorizationMode}
                        </span>
                        <div
                            className={`relative w-12 h-6 rounded-full transition-colors ${memorizationMode ? 'bg-primary' : 'bg-secondary'
                                }`}
                        >
                            <span
                                className={`absolute top-1 left-1 w-4 h-4 bg-white rounded-full transition-transform ${memorizationMode ? 'translate-x-6' : ''
                                    }`}
                            />
                        </div>
                    </label>
                    {memorizationMode && (
                        <p className="text-xs text-muted-foreground mt-2">
                            {ui.tapToReveal}
                        </p>
                    )}
                </div>

                {/* Reciter Selection */}
                <div className="mb-6">
                    <label className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                        <Volume2 className="w-4 h-4" />
                        {ui.reciter}
                    </label>
                    <select
                        value={selectedReciterId}
                        onChange={(e) => setReciter(e.target.value)}
                        className="w-full bg-secondary border-none rounded-lg px-4 py-3 text-sm focus:ring-2 focus:ring-primary/20 outline-none cursor-pointer"
                    >
                        {RECITERS.map((reciter) => (
                            <option key={reciter.id} value={reciter.identifier}>
                                {reciter.country} {reciter.nameLocal} ({reciter.style})
                            </option>
                        ))}
                    </select>
                    <p className="text-xs text-muted-foreground mt-2">
                        {RECITERS.length} {labels.recitersAvailable}
                    </p>
                </div>

                {/* Arabic Font Selection */}
                <div className="mb-6">
                    <label className="text-sm font-medium text-muted-foreground mb-3 flex items-center gap-2">
                        <Type className="w-4 h-4" />
                        {ui.arabicFont}
                    </label>
                    {rawArabicFont.trim() === UNAVAILABLE_ARABIC_FONT && <p role="status"
                        dir={currentLanguage === 'ar' || currentLanguage === 'ur' ? 'rtl' : 'ltr'}
                        className="text-sm text-muted-foreground mb-3 leading-relaxed">
                        {getLegacyFontNotice(currentLanguage)}
                    </p>}
                    <div className="grid grid-cols-2 gap-2">
                        {ARABIC_FONT_OPTIONS.map((font) => (
                            <button
                                key={font.id}
                                aria-pressed={resolveArabicFont(arabicFont) === font.id}
                                onClick={() => setArabicFont(font.id)}
                                className={`py-2 px-3 rounded-lg text-sm transition-colors text-left border ${resolveArabicFont(arabicFont) === font.id
                                    ? 'bg-primary/10 border-primary text-primary font-medium'
                                    : 'bg-secondary border-transparent hover:bg-secondary/80'
                                    }`}
                                style={{ fontFamily: arabicFontStack(font.id) }}
                            >
                                {font.id === 'Scheherazade New' ? font.id : ui[font.labelKey]}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Arabic Font Size */}
                <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                        <label className="text-sm font-medium text-muted-foreground">
                            {ui.arabicFontSize}
                        </label>
                        <span className="text-sm font-mono bg-secondary px-2 py-1 rounded">
                            {arabicFontSize}px
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setArabicFontSize(Math.max(20, arabicFontSize - 2))}
                            className="p-2 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
                            disabled={arabicFontSize <= 20}
                        >
                            <Minus className="w-4 h-4" />
                        </button>
                        <input
                            type="range"
                            min="20"
                            max="48"
                            value={arabicFontSize}
                            onChange={(e) => setArabicFontSize(Number(e.target.value))}
                            className="flex-1 accent-primary"
                        />
                        <button
                            onClick={() => setArabicFontSize(Math.min(48, arabicFontSize + 2))}
                            className="p-2 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
                            disabled={arabicFontSize >= 48}
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                    {/* Preview */}
                    <p
                        key={`arabic-preview-${arabicFontSize}-${arabicFont}`}
                        className="text-right mt-3 font-arabic preview-text text-foreground transition-all duration-300"
                        dir="rtl"
                        style={{ fontSize: `${arabicFontSize}px`, fontFamily: arabicFontStack(arabicFont) }}
                    >
                        بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ
                    </p>
                </div>

                {/* Meal Font Size */}
                <div className="mb-6">
                    <div className="flex items-center justify-between mb-3">
                        <label className="text-sm font-medium text-muted-foreground">
                            {ui.mealFontSize}
                        </label>
                        <span className="text-sm font-mono bg-secondary px-2 py-1 rounded">
                            {mealFontSize}px
                        </span>
                    </div>
                    <div className="flex items-center gap-3">
                        <button
                            onClick={() => setMealFontSize(Math.max(14, mealFontSize - 1))}
                            className="p-2 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
                            disabled={mealFontSize <= 14}
                        >
                            <Minus className="w-4 h-4" />
                        </button>
                        <input
                            type="range"
                            min="14"
                            max="28"
                            value={mealFontSize}
                            onChange={(e) => setMealFontSize(Number(e.target.value))}
                            className="flex-1 accent-primary"
                        />
                        <button
                            onClick={() => setMealFontSize(Math.min(28, mealFontSize + 1))}
                            className="p-2 bg-secondary rounded-lg hover:bg-secondary/80 transition-colors"
                            disabled={mealFontSize >= 28}
                        >
                            <Plus className="w-4 h-4" />
                        </button>
                    </div>
                    {/* Preview */}
                    <p
                        className="mt-3 text-muted-foreground"
                        style={{ fontSize: `${mealFontSize}px` }}
                    >
                        Rahman ve Rahim olan Allah'ın adıyla
                    </p>
                </div>

                {/* Brand Signature */}
                <div className="mt-8 pt-6 border-t border-border/50">
                    <div className="text-center space-y-3">
                        {/* Contact & Legal */}
                        <div className="flex items-center justify-center gap-4">
                            <a
                                href="mailto:info@arfhause.com"
                                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                            >
                                <span>📧</span>
                                <span>{labels.contact}</span>
                            </a>
                            <a
                                href="https://mtkaya.github.io/kuran-app/privacy-policy.html"
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors"
                            >
                                <span>🔒</span>
                                <span>{labels.privacy}</span>
                            </a>
                        </div>

                        {/* Sources — the transliteration corpus is CC BY-NC-SA,
                            which requires this credit to stay visible */}
                        <div className="pt-4 border-t border-border/50 space-y-1.5">
                            <p className="text-xs font-medium text-muted-foreground">{ui.sources}</p>
                            <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                                {ui.sourceTransliteration}{' '}
                                <a
                                    href="https://acikkuran.com"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary/80 hover:text-primary underline underline-offset-2"
                                >
                                    Açık Kuran
                                </a>
                                {' · '}
                                <a
                                    href="https://creativecommons.org/licenses/by-nc-sa/4.0/"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary/80 hover:text-primary underline underline-offset-2"
                                >
                                    CC BY-NC-SA 4.0
                                </a>
                            </p>
                            <p className="text-[11px] leading-relaxed text-muted-foreground/70">
                                {ui.sourceTransliterationConvention}{' '}
                                <a
                                    href="https://tanzil.net/trans/en.transliteration"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="text-primary/80 hover:text-primary underline underline-offset-2"
                                >
                                    Tanzil.net
                                </a>
                            </p>
                        </div>

                        {/* Brand Signature */}
                        <div className="flex flex-col items-center gap-1">
                            <div className="w-12 h-px bg-gradient-to-r from-transparent via-primary/50 to-transparent"></div>
                            <p className="text-xs text-muted-foreground/70 font-light tracking-wider">
                                {labels.brandBy}
                            </p>
                            <p className="text-xs text-muted-foreground" dir="ltr">{labels.version} {nativeInfo?.version ?? version}{nativeInfo ? ` (${nativeInfo.build}) · ${nativeInfo.name}` : ''}</p>
                            <button type="button" className="min-h-12 px-4 text-sm text-primary underline underline-offset-4"
                                onClick={() => { onClose(); window.dispatchEvent(new Event(INTRO_REPLAY_EVENT)); }}>
                                {labels.replayIntro}
                            </button>
                            <p className="text-[10px] text-muted-foreground/50 tracking-widest">
                                © 2026
                            </p>
                        </div>
                    </div>
                </div>
            </div>
        </>
    );
};
