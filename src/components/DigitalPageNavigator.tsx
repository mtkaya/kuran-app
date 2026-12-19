import { useCallback, useEffect, useId, useState } from 'react';
import type { Surah } from '../types';
import { useLanguage } from '../context/LanguageContext';
import { getUIStrings } from '../i18n/strings';
import { getReadingCenterStrings } from '../i18n/readingCenter';
import { getDigitalReaderStrings } from '../i18n/digitalReader';
import { validDigitalPage } from '../utils/digitalReader';
import { ReaderDialog } from './ReaderDialog';

interface Props {
    isOpen: boolean; currentPage: number; surahs: Surah[];
    onClose: () => void; onPageChange: (page: number) => void;
}
export function DigitalPageNavigator({ isOpen, currentPage, surahs, onClose, onPageChange }: Props) {
    const { currentLanguage } = useLanguage();
    const s = getDigitalReaderStrings(currentLanguage), ui = getUIStrings(currentLanguage), center = getReadingCenterStrings(currentLanguage);
    const [draft, setDraft] = useState(String(currentPage));
    const [invalid, setInvalid] = useState(false);
    const id = useId();
    const close = useCallback(() => onClose(), [onClose]);
    useEffect(() => { if (isOpen) { setDraft(String(currentPage)); setInvalid(false); } }, [isOpen, currentPage]);
    if (!isOpen) return null;
    return <ReaderDialog title={s.navigate} closeLabel={ui.close} onClose={close}>
        <form className="digital-page-form" noValidate onSubmit={event => {
            event.preventDefault(); const page = validDigitalPage(draft); setInvalid(page === null);
            if (page !== null) { onPageChange(page); onClose(); }
        }}>
            <label>{ui.page}<input type="text" inputMode="numeric" value={draft} aria-invalid={invalid} aria-describedby={invalid ? `${id}-error` : undefined}
                onChange={event => { setDraft(event.target.value); setInvalid(false); }} /></label>
            <button type="submit">{s.go}</button>
            {invalid && <p role="alert" id={`${id}-error`}>{s.invalidPage}</p>}
        </form>
        <label className="digital-surah-picker">{center.chapters}<select value="" onChange={event => {
            const surah = surahs.find(item => item.id === Number(event.target.value));
            const page = surah?.ayahs[0]?.page;
            if (page && validDigitalPage(String(page))) { onPageChange(page); onClose(); }
        }}><option value="" disabled>{center.chapters}</option>
            {surahs.map(surah => <option value={surah.id} key={surah.id} disabled={!surah.ayahs[0]?.page}>{surah.id} · {surah.name_turkish}</option>)}
        </select></label>
    </ReaderDialog>;
}
