import { ReactNode, useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { PersistenceNotice } from './PersistenceNotice';

interface Props {
    title: string;
    closeLabel: string;
    onClose: () => void;
    children: ReactNode;
    contents?: boolean;
}

export function ReaderDialog({ title, closeLabel, onClose, children, contents = false }: Props) {
    const panel = useRef<HTMLElement>(null);
    useEffect(() => {
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
        const focusable = () => Array.from(panel.current?.querySelectorAll<HTMLElement>(
            'button:not([disabled]), a[href], input:not([disabled]), select:not([disabled]), textarea:not([disabled])'
        ) ?? []).filter(element => !element.closest('[hidden]'));
        focusable()[0]?.focus();
        const onKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') { event.preventDefault(); onClose(); }
            if (event.key !== 'Tab') return;
            const elements = focusable();
            const first = elements[0], last = elements[elements.length - 1];
            if (event.shiftKey && (document.activeElement === first || !panel.current?.contains(document.activeElement))) {
                event.preventDefault(); last?.focus();
            } else if (!event.shiftKey && (document.activeElement === last || !panel.current?.contains(document.activeElement))) {
                event.preventDefault(); first?.focus();
            }
        };
        document.addEventListener('keydown', onKeyDown);
        const onNativeBack = (event: Event) => { event.preventDefault(); onClose(); };
        window.addEventListener('kuran-native-back', onNativeBack);
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            window.removeEventListener('kuran-native-back', onNativeBack);
            previous?.focus();
        };
    }, [onClose]);

    return <div className="reader-dialog-backdrop" onMouseDown={event => {
        if (event.target === event.currentTarget) onClose();
    }}>
        <section ref={panel} role="dialog" aria-modal="true" aria-label={title}
            className={`reader-dialog ${contents ? 'reader-dialog--contents' : ''}`}>
            <div className="reader-dialog-heading">
                <h2>{title}</h2>
                <button type="button" className="reader-icon-button" onClick={onClose} aria-label={closeLabel}><X size={22} /></button>
            </div>
            <div className="reader-dialog-body"><PersistenceNotice inline />{children}</div>
        </section>
    </div>;
}
