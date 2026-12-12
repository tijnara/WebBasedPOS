// src/components/pos/BarcodeScannerModal.jsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogCloseButton } from '../ui';
import { useZxing } from 'react-zxing';
import { useStore } from '../../store/useStore';
import { Barcode, Camera, AlertCircle } from 'lucide-react';

const DEMO_STORE_ID = 900001;
const PREFERRED_SCANNER_STORAGE_KEY = 'preferredScannerId';

const BarcodeScannerModal = ({ isOpen, onClose, onScan }) => {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);

    const [error, setError] = useState('');
    const [devices, setDevices] = useState([]);
    const [selectedDeviceId, setSelectedDeviceId] = useState('');
    const [isInitialized, setIsInitialized] = useState(false);

    const hasDecodedRef = useRef(false);
    const onScanRef = useRef(onScan);
    const onCloseRef = useRef(onClose);

    useEffect(() => {
        onScanRef.current = onScan;
        onCloseRef.current = onClose;
    }, [onScan, onClose]);

    useEffect(() => {
        if (!isOpen) {
            setError('');
            setDevices([]);
            setSelectedDeviceId('');
            setIsInitialized(false);
            hasDecodedRef.current = false;
            return;
        }

        let isMounted = true;
        hasDecodedRef.current = false;
        setError('');
        setIsInitialized(false);

        const initializeCamera = async () => {
            if (
                typeof window === 'undefined' ||
                !navigator?.mediaDevices?.getUserMedia ||
                !navigator?.mediaDevices?.enumerateDevices
            ) {
                if (isMounted) {
                    setError('Camera API is unavailable in this browser or context.');
                    setIsInitialized(true);
                }
                return;
            }

            try {
                let stream = null;
                try {
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: { facingMode: { ideal: 'environment' } },
                        audio: false,
                    });
                } catch {
                    stream = await navigator.mediaDevices.getUserMedia({
                        video: true,
                        audio: false,
                    });
                }

                if (stream) {
                    stream.getTracks().forEach((track) => track.stop());
                }

                const mediaDevices = await navigator.mediaDevices.enumerateDevices();
                const videoDevices = mediaDevices.filter((device) => device.kind === 'videoinput');

                if (!isMounted) return;

                setDevices(videoDevices);

                if (videoDevices.length > 0) {
                    let preferredId = '';
                    if (!isDemo) {
                        try {
                            preferredId = window.localStorage.getItem(PREFERRED_SCANNER_STORAGE_KEY) || '';
                        } catch {
                            preferredId = '';
                        }
                    }

                    const isPreferredValid =
                        preferredId && videoDevices.some((d) => d.deviceId === preferredId);

                    if (isPreferredValid) {
                        setSelectedDeviceId(preferredId);
                    } else {
                        const backCamera = videoDevices.find((d) =>
                            /back|rear|environment/i.test(d.label)
                        );
                        const usbCamera = videoDevices.find((d) =>
                            /usb|external|scanner|cam/i.test(d.label)
                        );
                        const bestCamera = backCamera || usbCamera || videoDevices[0];
                        setSelectedDeviceId(bestCamera.deviceId);

                        if (!isDemo && (backCamera || usbCamera)) {
                            try {
                                window.localStorage.setItem(
                                    PREFERRED_SCANNER_STORAGE_KEY,
                                    bestCamera.deviceId
                                );
                            } catch {
                                // Ignore storage quota/privacy restrictions
                            }
                        }
                    }
                } else {
                    setError('No camera device found.');
                }

                setIsInitialized(true);
            } catch (err) {
                if (!isMounted) return;
                const isPermissionOrContextIssue =
                    err?.name === 'NotAllowedError' ||
                    err?.name === 'NotSupportedError' ||
                    err?.name === 'PermissionDeniedError';

                setError(
                    isPermissionOrContextIssue
                        ? 'Camera permission denied. Please allow camera access and use HTTPS or localhost.'
                        : `Camera Error: ${err?.message || err?.name || 'Unable to access camera'}`
                );
                setIsInitialized(true);
            }
        };

        initializeCamera();

        return () => {
            isMounted = false;
        };
    }, [isOpen, isDemo]);

    const handleDecodeResult = useCallback((result) => {
        if (hasDecodedRef.current) return;
        const text = String(result?.getText?.() || '').trim();
        if (!text) return;

        hasDecodedRef.current = true;
        onScanRef.current?.(text);
        onCloseRef.current?.();
    }, []);

    const handleDecodeError = useCallback((err) => {
        if (!err || err.name === 'NotFoundException') return;
        console.warn('ZXing scan warning:', err);
    }, []);

    const { ref } = useZxing({
        paused: !isOpen || !isInitialized || Boolean(error),
        onDecodeResult: handleDecodeResult,
        onError: handleDecodeError,
        deviceId: selectedDeviceId || undefined,
        constraints: !selectedDeviceId
            ? { video: { facingMode: { ideal: 'environment' } }, audio: false }
            : undefined,
    });

    const handleDeviceChange = (e) => {
        const id = e.target.value;
        hasDecodedRef.current = false;
        setError('');
        setSelectedDeviceId(id);
        if (isDemo) return;
        try {
            window.localStorage.setItem(PREFERRED_SCANNER_STORAGE_KEY, id);
        } catch {
            // Ignore storage errors
        }
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={(open) => !open && onClose?.()}>
            <DialogContent className="max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden shadow-2xl">
                <DialogHeader className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-between">
                    <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
                        <Barcode className="w-4 h-4 text-[#659000] dark:text-lime-400" />
                        <span>Scan Barcode</span>
                    </DialogTitle>
                    <DialogCloseButton
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                    />
                </DialogHeader>

                <div className="p-4 sm:p-5 space-y-3">
                    {devices.length > 0 && (
                        <div className="space-y-1">
                            <label
                                htmlFor="pos-barcode-camera-select"
                                className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5"
                            >
                                <Camera className="w-3.5 h-3.5 text-[#659000] dark:text-lime-400" />
                                <span>Camera Source</span>
                            </label>
                            <select
                                id="pos-barcode-camera-select"
                                className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 text-xs sm:text-sm font-semibold rounded-xl p-2.5 cursor-pointer outline-none focus:border-[#8DB600]"
                                value={selectedDeviceId}
                                onChange={handleDeviceChange}
                            >
                                {devices.map((device, index) => (
                                    <option key={device.deviceId} value={device.deviceId}>
                                        {device.label || `Camera ${index + 1}`}
                                    </option>
                                ))}
                            </select>
                        </div>
                    )}

                    {!isInitialized && !error && (
                        <div className="text-center text-xs sm:text-sm font-semibold text-blue-700 dark:text-blue-300 bg-blue-50 dark:bg-blue-950/50 p-3 rounded-xl border border-blue-200 dark:border-blue-800">
                            Requesting camera access...
                        </div>
                    )}

                    {error && (
                        <div className="text-xs sm:text-sm font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 p-3 rounded-xl border border-rose-200 dark:border-rose-800 flex items-start gap-2">
                            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                            <span>{error}</span>
                        </div>
                    )}

                    <div className="relative aspect-square bg-slate-950 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 flex items-center justify-center">
                        <video
                            ref={ref}
                            muted
                            playsInline
                            className="w-full h-full object-cover"
                        />
                        {!error && (
                            <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                                <div className="w-60 sm:w-64 h-36 sm:h-40 border-2 border-rose-500 rounded-xl shadow-[0_0_0_999px_rgba(0,0,0,0.45)]" />
                                <div className="absolute top-1/2 w-full h-0.5 bg-rose-500/50" />
                            </div>
                        )}
                    </div>

                    <p className="text-center text-xs text-slate-500 dark:text-slate-400 min-h-[18px]">
                        {!error ? 'Align the product barcode inside the frame' : ''}
                    </p>
                </div>
            </DialogContent>
        </Dialog>
    );
};

export default BarcodeScannerModal;