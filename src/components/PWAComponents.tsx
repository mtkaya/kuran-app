import React from 'react';
import { usePWA } from '../hooks/usePWA';
import { Download, X, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useLanguage } from '../context/LanguageContext';
import { getAppUiStrings } from '../i18n/appUi';
import { getUIStrings } from '../i18n/strings';

/**
 * PWA Install Banner - Shows installation prompt for supported browsers
 */
export function PWAInstallBanner() {
    const { isInstallable, isInstalled, isIOS, isIPad, promptInstall } = usePWA();
    const { currentLanguage } = useLanguage();
    const labels = getAppUiStrings(currentLanguage), ui = getUIStrings(currentLanguage);
    const [isDismissed, setIsDismissed] = React.useState(false);
    const [showIOSGuide, setShowIOSGuide] = React.useState(false);

    // Check if already dismissed in this session
    React.useEffect(() => {
        const dismissed = sessionStorage.getItem('pwa-banner-dismissed');
        if (dismissed) setIsDismissed(true);
    }, []);

    const handleDismiss = () => {
        setIsDismissed(true);
        sessionStorage.setItem('pwa-banner-dismissed', 'true');
    };

    const handleInstall = async () => {
        if (isIOS || isIPad) {
            setShowIOSGuide(true);
        } else {
            const installed = await promptInstall();
            if (installed) {
                handleDismiss();
            }
        }
    };

    if (isInstalled || isDismissed || !isInstallable) return null;

    return (
        <>
            <div className="pwa-install-banner">
                <div className="pwa-banner-content">
                    <Download size={20} />
                    <div className="pwa-banner-text">
                        <strong>{labels.installApp}</strong>
                        <span>{labels.installHint}</span>
                    </div>
                </div>
                <div className="pwa-banner-actions">
                    <button onClick={handleInstall} className="pwa-install-btn">
                        {labels.install}
                    </button>
                    <button onClick={handleDismiss} className="pwa-dismiss-btn" aria-label={ui.close}>
                        <X size={18} />
                    </button>
                </div>
            </div>

            {/* iOS Installation Guide Modal */}
            {showIOSGuide && (
                <div className="pwa-ios-guide-overlay" onClick={() => setShowIOSGuide(false)}>
                    <div className="pwa-ios-guide" onClick={(e) => e.stopPropagation()}>
                        <button className="pwa-guide-close" aria-label={ui.close} onClick={() => setShowIOSGuide(false)}>
                            <X size={20} />
                        </button>
                        <h3>📱 {isIPad ? 'iPad' : 'iPhone'} · {labels.install}</h3>
                        <ol>
                            <li>
                                {labels.safariShare}
                                <span className="ios-share-icon">⬆️</span>
                            </li>
                            <li>
                                {labels.addHome}
                            </li>
                            <li>
                                {labels.tapAdd}
                            </li>
                        </ol>
                        <p className="pwa-guide-note">
                            {labels.installNote}
                        </p>
                    </div>
                </div>
            )}
        </>
    );
}

/**
 * PWA Update Banner - Shows when a new version is available
 */
export function PWAUpdateBanner() {
    const { isUpdateAvailable, updateApp } = usePWA();
    const { currentLanguage } = useLanguage();
    const labels = getAppUiStrings(currentLanguage);

    if (!isUpdateAvailable) return null;

    return (
        <div className="pwa-update-banner">
            <div className="pwa-banner-content">
                <RefreshCw size={20} />
                <span>{labels.updateAvailable}</span>
            </div>
            <button onClick={updateApp} className="pwa-update-btn">
                {labels.update}
            </button>
        </div>
    );
}

/**
 * Offline Indicator - Shows when the app is offline
 */
export function OfflineIndicator() {
    const { isOnline } = usePWA();
    const { currentLanguage } = useLanguage();

    if (isOnline) return null;

    return (
        <div className="offline-indicator">
            <WifiOff size={16} />
            <span>{getAppUiStrings(currentLanguage).offline}</span>
        </div>
    );
}

/**
 * Online Indicator - Optional, shows connection restored
 */
export function OnlineIndicator() {
    const { isOnline } = usePWA();
    const { currentLanguage } = useLanguage();
    const [showOnline, setShowOnline] = React.useState(false);
    const wasOffline = React.useRef(false);

    React.useEffect(() => {
        if (!isOnline) {
            wasOffline.current = true;
        } else if (wasOffline.current) {
            setShowOnline(true);
            const timer = setTimeout(() => {
                setShowOnline(false);
                wasOffline.current = false;
            }, 3000);
            return () => clearTimeout(timer);
        }
    }, [isOnline]);

    if (!showOnline) return null;

    return (
        <div className="online-indicator">
            <Wifi size={16} />
            <span>{getAppUiStrings(currentLanguage).online}</span>
        </div>
    );
}
