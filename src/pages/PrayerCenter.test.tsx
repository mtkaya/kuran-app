import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { LanguageProvider } from '../context/LanguageContext';
import PrayerCenter from './PrayerCenter';
import { PRAYER_STORAGE_KEY } from '../prayer/storage';
import type { HuaweiTransport } from '../prayer/huawei';
const t: HuaweiTransport={availability:vi.fn().mockResolvedValue({available:false,reason:'iphone-required'}),devices:vi.fn(),sync:vi.fn(),cancelSync:vi.fn().mockResolvedValue(undefined)};
const mount=()=>render(<MemoryRouter><LanguageProvider><PrayerCenter base={null} transport={t}/></LanguageProvider></MemoryRouter>);
describe('navy prayer center honest states',()=>{
    beforeEach(()=>{localStorage.clear();localStorage.setItem('quran-app-language','tr');vi.clearAllMocks();});
    afterEach(()=>cleanup());
    it('shows setup requirements without invented times or connection success',async()=>{
        mount();expect(screen.getByRole('heading',{name:'Namaz vakitleri'})).toBeInTheDocument();
        expect(screen.getByText(/Canlı Diyanet ve fiziksel saat testleri yapılmadı/)).toBeInTheDocument();
        expect(screen.getByText(/Namaz vakti hizmeti henüz yapılandırılmadı/)).toBeInTheDocument();
        expect(await screen.findByText(/yerel iPhone uygulaması gerektirir/)).toBeInTheDocument();
        expect(screen.getByRole('button',{name:'Saate eşitle'})).toBeDisabled();expect(screen.getByRole('button',{name:'Vakitleri yenile'})).toBeDisabled();
        expect(t.devices).not.toHaveBeenCalled();expect(t.sync).not.toHaveBeenCalled();
    });
    it('shows a corrupted-cache warning until an explicit save retry succeeds',()=>{
        localStorage.setItem(PRAYER_STORAGE_KEY,'broken');mount();expect(screen.getByRole('alert')).toHaveTextContent(/kaydedilemedi/);
        expect(localStorage.getItem(PRAYER_STORAGE_KEY)).toBe('broken');fireEvent.click(screen.getByRole('button',{name:'Yeniden kaydet'}));expect(screen.queryByRole('alert')).toBeNull();
    });
});
