import type { LanguageCode } from '../context/LanguageContext';
import translations from './brand.json';

interface BrandCopy {
    headline: string[];
    subtitle: string[];
    tagline: string;
}

const copy: Record<LanguageCode, BrandCopy> = translations;

export function getBrandCopy(language: LanguageCode): BrandCopy {
    return copy[language];
}

export function getBrandDirection(language: LanguageCode): 'rtl' | 'ltr' {
    return language === 'ar' || language === 'ur' ? 'rtl' : 'ltr';
}
