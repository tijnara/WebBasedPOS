// src/components/pos/ScanSalesListModal.jsx
import React, { useState, useRef, useEffect } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import {
    Check, Loader2, Clock, Ban, AlertTriangle
} from 'lucide-react';
import { format } from 'date-fns';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { useSaveCustomerEntry } from '../../hooks/useCustomerMutations';
import { useScannedLogs } from '../../hooks/useScannedLogs';
import { useScanQuota } from '../../hooks/useScanQuota';
import { useSettings } from '../../hooks/useSettings';
import { logActivity } from '../../hooks/useActivityLogs';
import currency from 'currency.js';
import ScanSalesListTour from './ScanSalesListTour';
import ScanSalesListModalHeader from './scan-sales-list/ScanSalesListModalHeader';
import {
    DEMO_STORE_ID,
    getManilaTodayStr,
    getManilaTimeStr,
    extractReadableErrorMessage,
    compressImage,
    dataUrlToBlob,
    matchCustomerAccount,
} from './scan-sales-list/scanSalesListUtils';
import ScanCaptureZone from './scan-sales-list/ScanCaptureZone';
import ScanImagePreviewBanner from './scan-sales-list/ScanImagePreviewBanner';
import ScanReviewTable from './scan-sales-list/ScanReviewTable';
import ScanSavedLogsTab from './scan-sales-list/ScanSavedLogsTab';

export default function ScanSalesListModal({ isOpen, onClose, products = [], onSuccess }) {
    const queryClient = useQueryClient();
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const saveCustomerEntry = useSaveCustomerEntry();
    const { data: businessSettings } = useSettings();
    const { data: scanQuota } = useScanQuota();
    const { data: savedLogs = [], isLoading: isLoadingLogs } = useScannedLogs();

    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const parsedStoreId = Number(user?.store_id);
    const targetStoreId =
        !isDemo && Number.isFinite(parsedStoreId) && parsedStoreId > 0
            ? parsedStoreId
            : null;
    const modalLogo = isDemo ? '/logo-square.png' : (businessSettings?.logo_url || '/logo-square.png');

    const [modalTab, setModalTab] = useState('scan');
    const [previewLog, setPreviewLog] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [parsedItems, setParsedItems] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [errorMessage, setErrorMessage] = useState('');
    const [cooldownSec, setCooldownSec] = useState(0);
    const [dailyExhaustedLocal, setDailyExhaustedLocal] = useState(false);

    const [deliveryDate, setDeliveryDate] = useState(getManilaTodayStr);

    const cameraInputRef = useRef(null);
    const uploadInputRef = useRef(null);

    useEffect(() => {
        if (!isOpen || isDemo) return;
        const quotaCooldown = Number(scanQuota?.cooldownSeconds) || 0;
        if (quotaCooldown > 0) {
            setCooldownSec((prev) => Math.max(prev, quotaCooldown));
        }
        if (scanQuota && !scanQuota.exhaustedByGoogle429 && scanQuota.remainingToday > 0) {
            setDailyExhaustedLocal(false);
        }
    }, [isOpen, isDemo, scanQuota]);

    useEffect(() => {
        if (!isOpen || isDemo || cooldownSec <= 0) return undefined;

        const timer = setInterval(() => {
            setCooldownSec((prev) => {
                if (prev <= 1) {
                    queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
                    return 0;
                }
                return prev - 1;
            });
        }, 1000);

        return () => clearInterval(timer);
    }, [isOpen, isDemo, cooldownSec, queryClient]);

    useEffect(() => {
        if (!isOpen) return undefined;
        if (isDemo || !targetStoreId) {
            setCustomers([]);
            return undefined;
        }

        let cancelled = false;
        const fetchCustomers = async () => {
            try {
                const { data, error } = await supabase
                    .from('customers')
                    .select('id, name, credit_balance, phone, address')
                    .eq('store_id', targetStoreId)
                    .order('name');

                if (!cancelled && !error && data) {
                    setCustomers(data);
                }
            } catch (err) {
                console.error('Error fetching customers:', err);
            }
        };

        fetchCustomers();
        return () => {
            cancelled = true;
        };
    }, [isOpen, isDemo, targetStoreId]);

    if (!isOpen) return null;

    const isDailyExhausted = !isDemo && (dailyExhaustedLocal || Boolean(scanQuota?.exhaustedByGoogle429));
    const isScanBlocked = isDemo || !targetStoreId || isAnalyzing || isSaving || isDailyExhausted || cooldownSec > 0;

    const grandTotal = parsedItems.reduce((sum, item) => sum + (Number(item.total_amount) || 0), 0);
    const totalCreditAmount = parsedItems
        .filter((item) => item.payment_method === 'Credit')
        .reduce((sum, item) => sum + (Number(item.total_amount) || 0), 0);

    const tenantPrimaryBtnStyle = {
        background:
            'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.96) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.84) 100%)',
        boxShadow:
            '0 8px 18px -4px rgba(var(--store-accent-rgb, 106, 191, 69), 0.38), inset 0 1px 0 rgba(255, 255, 255, 0.42)',
    };

    const tenantSoftPillStyle = {
        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.34)',
        color: 'var(--store-accent-text, var(--store-accent, #059669))',
    };

    const processImage = async (base64String) => {
        if (!base64String) return;
        if (isDemo || !targetStoreId) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'AI delivery sheet scanning is disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }

        try {
            setErrorMessage('');
            setIsAnalyzing(true);

            const res = await fetch('/api/scan-sales-list', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    imageBase64: base64String,
                    mimeType: 'image/jpeg',
                    storeId: targetStoreId,
                    staffId: user?.id || null,
                    staffName: user?.name || 'Staff',
                    products: products.map((p) => ({
                        id: p.id,
                        name: p.name,
                        price: Number(p.price) || 0,
                    })),
                }),
            });

            const result = await res.json();
            queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });

            if (!res.ok) {
                if (res.status === 429 || result?.rateLimited) {
                    if (result?.quotaType === 'RPD') {
                        setDailyExhaustedLocal(true);
                    } else {
                        const waitSec = Math.max(1, Number(result?.retryAfterSec) || 60);
                        setCooldownSec(waitSec);
                    }
                }
                const msg = extractReadableErrorMessage(result?.error || result);
                setErrorMessage(msg);
                addToast?.({
                    title: res.status === 503 ? 'AI Model Busy' : 'Scan Error',
                    description: msg,
                    variant: 'destructive',
                });
                return;
            }

            const rawData = result.data || [];
            const enrichedData = rawData.map((item) => {
                const matched = matchCustomerAccount(item.customer_name, customers);
                return {
                    ...item,
                    customer_id: matched?.id || null,
                    matched_account_name: matched?.name || null,
                };
            });

            setParsedItems(enrichedData);

            await logActivity({
                user: { ...user, store_id: targetStoreId },
                action: 'SCAN',
                entity_type: 'SCAN_LIST',
                description:
                    enrichedData.length > 0
                        ? `Scanned delivery list image on POS (${enrichedData.length} rows detected for ${deliveryDate})`
                        : 'Scanned delivery list image on POS (no readable sales rows detected)',
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            if (enrichedData.length === 0) {
                const msg = 'Could not detect clear sales rows in this photo.';
                setErrorMessage(msg);
                addToast?.({ title: 'No entries detected', description: msg, variant: 'warning' });
            }
        } catch (err) {
            const msg = extractReadableErrorMessage(err);
            setErrorMessage(msg);
            addToast?.({ title: 'Scan Error', description: msg, variant: 'destructive' });
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';

        if (isDemo || !targetStoreId) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'AI delivery sheet scanning is disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }

        if (isDailyExhausted) {
            const msg = `Daily scan limit reached. Quota resets at ${scanQuota?.manilaResetTime || '4:00 PM'} PHT.`;
            setErrorMessage(msg);
            addToast?.({ title: 'Daily Limit Reached', description: msg, variant: 'destructive' });
            return;
        }

        if (cooldownSec > 0) {
            const msg = `Please wait ${cooldownSec}s for the 1-minute speed cooldown to finish.`;
            setErrorMessage(msg);
            addToast?.({ title: 'Cooldown Active', description: msg, variant: 'warning' });
            return;
        }

        try {
            setErrorMessage('');
            setIsAnalyzing(true);
            setParsedItems([]);

            const compressedBase64 = await compressImage(file);
            setImagePreview(compressedBase64);

            await processImage(compressedBase64);
        } catch (err) {
            console.error(err);
            setIsAnalyzing(false);
            const msg = extractReadableErrorMessage(err);
            setErrorMessage(msg);
            addToast?.({ title: 'Image Error', description: msg, variant: 'destructive' });
        }
    };

    const updateItem = (index, field, value) => {
        if (isDemo) return;
        setParsedItems((prev) => {
            const updated = [...prev];
            updated[index] = { ...updated[index], [field]: value };

            if (field === 'quantity' || field === 'unit_price') {
                const qty = Number(field === 'quantity' ? value : updated[index].quantity) || 0;
                const price = Number(field === 'unit_price' ? value : updated[index].unit_price) || 0;
                updated[index].total_amount = qty * price;
            }

            if (field === 'customer_id') {
                const custId = value ? Number(value) : null;
                const cust = customers.find((c) => c.id === custId);
                updated[index].customer_id = custId;
                updated[index].matched_account_name = cust ? cust.name : null;

                if (
                    cust &&
                    (!updated[index].customer_name ||
                        updated[index].customer_name.toLowerCase() === 'walk-in' ||
                        updated[index].customer_name.toLowerCase() === 'new')
                ) {
                    updated[index].customer_name = cust.name;
                }
            }

            return updated;
        });
    };

    const removeItem = (index) => {
        if (isDemo) return;
        setParsedItems((prev) => prev.filter((_, i) => i !== index));
    };

    const handleAddNewItem = () => {
        if (isDemo) return;
        const defaultProduct =
            products.find((p) => p.name?.toLowerCase().includes('refill')) ||
            products[0] || { id: 1, name: 'Water Refill', price: 20 };
        const price = Number(defaultProduct.price) || 20;

        setParsedItems((prev) => [
            ...prev,
            {
                customer_name: '',
                customer_id: null,
                matched_account_name: null,
                product_id: defaultProduct.id,
                product_name: defaultProduct.name,
                quantity: 1,
                unit_price: price,
                total_amount: price,
                payment_method: 'Cash',
            },
        ]);
    };

    const persistScannedImage = async (targetDate, manilaIso) => {
        if (!imagePreview || isDemo || !targetStoreId) return;

        let finalImageUrl = imagePreview;

        try {
            const blob = dataUrlToBlob(imagePreview);
            const filePath = `store-${targetStoreId}/${targetDate}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
            const { error: uploadErr } = await supabase.storage
                .from('scanned-sheets')
                .upload(filePath, blob, { contentType: 'image/jpeg', upsert: false });

            if (!uploadErr) {
                const { data: pubData } = supabase.storage
                    .from('scanned-sheets')
                    .getPublicUrl(filePath);
                if (pubData?.publicUrl) {
                    finalImageUrl = pubData.publicUrl;
                }
            }
        } catch {
            // Fall back cleanly to compressed base64 data URL
        }

        const snapshot = parsedItems.map((item) => ({
            customer_name: (item.customer_name || 'Walk-in').trim(),
            product_name: item.product_name || 'Water Refill',
            quantity: Number(item.quantity) || 1,
            unit_price: Number(item.unit_price) || 0,
            total_amount: Number(item.total_amount) || 0,
            payment_method: item.payment_method || 'Cash',
        }));

        const logPayload = {
            store_id: targetStoreId,
            image_url: finalImageUrl,
            delivery_date: targetDate,
            items_count: parsedItems.length,
            total_amount: grandTotal,
            items_snapshot: snapshot,
            scanned_by: user?.id || null,
            scanned_by_name: user?.name || 'Staff',
            created_at: manilaIso,
        };

        const { error: logErr } = await supabase
            .from('scanned_sales_logs')
            .insert([logPayload]);

        if (logErr) {
            console.warn('Could not save scanned sheet archive:', logErr.message);
        } else {
            queryClient.invalidateQueries({ queryKey: ['scanned-sales-logs'] });
            queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
        }
    };

    const handleConfirmAndRecord = async () => {
        if (isDemo || !targetStoreId) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Recording sales from scanned lists is disabled in the Demo Sandbox.',
                variant: 'warning',
            });
            return;
        }
        if (!parsedItems.length) return;
        setIsSaving(true);

        try {
            const now = new Date();
            const timeOfDay = getManilaTimeStr(now);
            const targetDate = deliveryDate || getManilaTodayStr();
            const manilaIso = new Date(`${targetDate}T${timeOfDay}+08:00`).toISOString();

            const defaultCatalogProduct =
                products.find((p) => p.name?.toLowerCase().includes('refill')) || products[0];

            const customerCreditIncrements = {};
            const stockDeductions = {};
            const newlyCreatedCustomers = {};

            for (const item of parsedItems) {
                const qty = Number(item.quantity) || 1;
                const unitPrice = Number(item.unit_price) || 0;
                const total = Number(item.total_amount) || qty * unitPrice;
                const customerName = (item.customer_name || 'Walk-in').trim();
                const isCredit = item.payment_method === 'Credit';

                let finalCustomerId = item.customer_id;

                const cleanName = customerName.toLowerCase();
                const isWalkIn = cleanName === 'walk-in' || cleanName === 'walkin' || cleanName === '';

                if (!finalCustomerId && !isWalkIn) {
                    if (newlyCreatedCustomers[cleanName]) {
                        finalCustomerId = newlyCreatedCustomers[cleanName];
                    } else {
                        const existingMatch = matchCustomerAccount(customerName, customers);
                        if (existingMatch) {
                            const mergeRes = await saveCustomerEntry.mutateAsync({
                                mode: 'existing',
                                existingCustomerId: existingMatch.id,
                                name: customerName,
                                linkSales: true,
                            });
                            finalCustomerId = mergeRes.customerId;
                            newlyCreatedCustomers[cleanName] = mergeRes.customerId;
                        } else {
                            const newCustRes = await saveCustomerEntry.mutateAsync({
                                mode: 'new',
                                name: customerName,
                                linkSales: true,
                            });
                            finalCustomerId = newCustRes.customerId;
                            newlyCreatedCustomers[cleanName] = newCustRes.customerId;
                        }
                    }
                }

                const salePayload = {
                    store_id: targetStoreId,
                    customername: customerName,
                    totalamount: total,
                    paymentmethod: item.payment_method || 'Cash',
                    status: isCredit ? 'Unpaid' : 'Completed',
                    saletimestamp: manilaIso,
                    created_by: user?.id || null,
                    ...(finalCustomerId ? { customerid: finalCustomerId } : {}),
                };

                const { data: saleData, error: saleErr } = await supabase
                    .from('sales')
                    .insert([salePayload])
                    .select('id')
                    .single();

                if (saleErr) throw saleErr;

                const finalProductId = item.product_id || defaultCatalogProduct?.id;
                const finalProductName =
                    item.product_name || defaultCatalogProduct?.name || 'Water Refill';

                if (finalProductId) {
                    const { error: itemErr } = await supabase.from('sale_items').insert([
                        {
                            store_id: targetStoreId,
                            sale_id: saleData.id,
                            product_id: finalProductId,
                            product_name: finalProductName,
                            quantity: qty,
                            price_at_sale: unitPrice,
                            subtotal: total,
                            cost_at_sale: 0,
                            discount_amount: 0,
                        },
                    ]);

                    if (itemErr) throw itemErr;
                    stockDeductions[finalProductId] = (stockDeductions[finalProductId] || 0) + qty;
                }

                if (isCredit && finalCustomerId) {
                    customerCreditIncrements[finalCustomerId] =
                        (customerCreditIncrements[finalCustomerId] || 0) + total;
                }
            }

            for (const [custIdStr, addedCredit] of Object.entries(customerCreditIncrements)) {
                const custId = Number(custIdStr);
                const currentCust = customers.find((c) => c.id === custId);
                const currentBalance = Number(currentCust?.credit_balance || 0);
                const newBalance = currentBalance + addedCredit;

                await supabase
                    .from('customers')
                    .update({ credit_balance: newBalance })
                    .eq('id', custId)
                    .eq('store_id', targetStoreId);
            }

            for (const [prodIdStr, deductQty] of Object.entries(stockDeductions)) {
                const prodId = Number(prodIdStr);
                try {
                    const { data: prodData, error: prodFetchErr } = await supabase
                        .from('products')
                        .select('*')
                        .eq('id', prodId)
                        .eq('store_id', targetStoreId)
                        .maybeSingle();

                    if (!prodFetchErr && prodData) {
                        if (
                            prodData.track_stock === false ||
                            prodData.is_tracked === false ||
                            prodData.category === 'Refills/Services'
                        ) {
                            continue;
                        }

                        const stockField = [
                            'stock_quantity',
                            'stock',
                            'quantity',
                            'inventory',
                            'current_stock',
                        ].find((field) => prodData[field] !== undefined && prodData[field] !== null);

                        if (stockField) {
                            const currentStock = Number(prodData[stockField]) || 0;
                            const newStock = Math.max(0, currentStock - deductQty);
                            await supabase
                                .from('products')
                                .update({ [stockField]: newStock })
                                .eq('id', prodId)
                                .eq('store_id', targetStoreId);
                        }
                    }
                } catch (stockSyncErr) {
                    console.warn(`Stock sync skipped for product ${prodId}:`, stockSyncErr.message);
                }
            }

            await persistScannedImage(targetDate, manilaIso);

            const addedCustomersCount = Object.keys(newlyCreatedCustomers).length;
            const creditCount = parsedItems.filter((i) => i.payment_method === 'Credit').length;
            const cashCount = parsedItems.length - creditCount;
            const autoAddText =
                addedCustomersCount > 0
                    ? ` • Auto-created/merged ${addedCustomersCount} customer(s)`
                    : '';

            await logActivity({
                user: { ...user, store_id: targetStoreId },
                action: 'CREATE',
                entity_type: 'SCAN_LIST',
                description: `Recorded ${parsedItems.length} sales via Scan List (${currency(grandTotal, { symbol: '₱' }).format()} — ${cashCount} Cash, ${creditCount} Utang) for delivery date ${targetDate}${autoAddText}`,
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            const formattedDeliveryDate = format(
                new Date(`${targetDate}T00:00:00+08:00`),
                'MMM d, yyyy'
            );
            addToast?.({
                title: 'Sales & Scan Image Saved',
                description: `Logged ${parsedItems.length} transactions and saved scan sheet for ${formattedDeliveryDate}!`,
                variant: 'success',
            });

            onSuccess?.();
            onClose?.();
        } catch (err) {
            console.error('Batch save error:', err);
            addToast?.({ title: 'Recording Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs z-[120] flex items-center justify-center p-3 sm:p-6 overflow-y-auto">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800 transition-colors">
                <ScanSalesListModalHeader
                    modalLogo={modalLogo}
                    modalTab={modalTab}
                    deliveryDate={deliveryDate}
                    onDeliveryDateChange={setDeliveryDate}
                    onClose={onClose}
                    isSaving={isSaving}
                    savedLogsCount={savedLogs.length}
                    onTabChange={setModalTab}
                />

                {modalTab === 'scan' && (
                    <>
                        <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
                            {isDemo && (
                                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 rounded-xl text-xs text-amber-900 dark:text-amber-200 font-semibold">
                                    Demo Mode is read-only. AI sheet uploads and transaction recording are disabled.
                                </div>
                            )}

                            {isDailyExhausted && (
                                <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 rounded-xl text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2.5">
                                    <Ban className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                                    <div className="space-y-0.5">
                                        <p className="font-extrabold">Daily Gemini Scan Limit Reached</p>
                                        <p className="text-[11px] text-rose-700/90 dark:text-rose-300/90">
                                            All free daily scan uploads have been used across this project. New uploads unlock at{' '}
                                            <strong>{scanQuota?.manilaResetTime || '4:00 PM'} PHT</strong>
                                            {scanQuota?.countdownText ? ` (in ${scanQuota.countdownText})` : ''}.
                                        </p>
                                    </div>
                                </div>
                            )}

                            {!isDailyExhausted && cooldownSec > 0 && (
                                <div className="p-3.5 bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 rounded-xl text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3">
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 animate-pulse shrink-0" />
                                        <div className="min-w-0">
                                            <p className="font-extrabold">1-Minute Scan Speed Limit Active</p>
                                            <p className="text-[11px] text-amber-700 dark:text-amber-300/90">
                                                Next photo upload unlocks automatically when the timer finishes.
                                            </p>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-lg bg-amber-500/15 border border-amber-500/35 font-mono font-black text-sm text-amber-800 dark:text-amber-300 shrink-0">
                                        {cooldownSec}s
                                    </span>
                                </div>
                            )}

                            {errorMessage && !isDailyExhausted && cooldownSec <= 0 && (
                                <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900/50 rounded-xl text-xs text-red-700 dark:text-red-400 flex items-center gap-2">
                                    <AlertTriangle className="w-4 h-4 shrink-0" />
                                    <span className="font-medium">{errorMessage}</span>
                                </div>
                            )}

                            {!imagePreview && (
                                <ScanCaptureZone
                                    isScanBlocked={isScanBlocked}
                                    cameraInputRef={cameraInputRef}
                                    uploadInputRef={uploadInputRef}
                                    modalLogo={modalLogo}
                                    tenantPrimaryBtnStyle={tenantPrimaryBtnStyle}
                                    isDemo={isDemo}
                                    cooldownSec={cooldownSec}
                                    isDailyExhausted={isDailyExhausted}
                                    onFileChange={handleFileChange}
                                />
                            )}

                            {imagePreview && (
                                <ScanImagePreviewBanner
                                    imagePreview={imagePreview}
                                    isAnalyzing={isAnalyzing}
                                    parsedItemsCount={parsedItems.length}
                                    isDailyExhausted={isDailyExhausted}
                                    isDemo={isDemo}
                                    cooldownSec={cooldownSec}
                                    isSaving={isSaving}
                                    tenantSoftPillStyle={tenantSoftPillStyle}
                                    onRetry={() => processImage(imagePreview)}
                                    onRetake={() => {
                                        setImagePreview(null);
                                        setParsedItems([]);
                                        setErrorMessage('');
                                    }}
                                />
                            )}

                            {isAnalyzing && (
                                <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                                    <Loader2
                                        className="w-8 h-8 animate-spin"
                                        style={{ color: 'var(--store-accent, #059669)' }}
                                    />
                                    <p className="text-sm font-bold text-slate-700 dark:text-slate-200">AI is parsing the delivery log...</p>
                                    <p className="text-xs text-slate-400 dark:text-slate-500">Transcribing names, matching products &amp; checking registered customers</p>
                                </div>
                            )}

                            {!isAnalyzing && parsedItems.length > 0 && (
                                <ScanReviewTable
                                    parsedItems={parsedItems}
                                    customers={customers}
                                    products={products}
                                    grandTotal={grandTotal}
                                    totalCreditAmount={totalCreditAmount}
                                    isDemo={isDemo}
                                    tenantSoftPillStyle={tenantSoftPillStyle}
                                    onUpdateItem={updateItem}
                                    onRemoveItem={removeItem}
                                    onAddNewItem={handleAddNewItem}
                                />
                            )}
                        </div>

                        <div
                            id="tour-scan-save-bar"
                            className="p-4 bg-slate-50 dark:bg-slate-900/95 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 transition-colors"
                        >
                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSaving}
                                className="px-4 py-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                            >
                                Cancel
                            </button>

                            <button
                                type="button"
                                onClick={handleConfirmAndRecord}
                                disabled={isDemo || !targetStoreId || isSaving || isAnalyzing || parsedItems.length === 0}
                                style={
                                    !isDemo && targetStoreId && !isSaving && !isAnalyzing && parsedItems.length > 0
                                        ? tenantPrimaryBtnStyle
                                        : undefined
                                }
                                className="flex-1 max-w-xs px-4 py-2.5 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-xl text-xs font-black shadow-md hover:brightness-95 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                            >
                                {isSaving ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" /> Saving Sales &amp; Image...
                                    </>
                                ) : (
                                    <>
                                        <Check className="w-4 h-4" /> Save {parsedItems.length} Sales ({currency(grandTotal, { symbol: '₱' }).format()})
                                    </>
                                )}
                            </button>
                        </div>
                    </>
                )}

                {modalTab === 'history' && (
                    <ScanSavedLogsTab
                        isLoadingLogs={isLoadingLogs}
                        savedLogs={savedLogs}
                        previewLog={previewLog}
                        setPreviewLog={setPreviewLog}
                        tenantSoftPillStyle={tenantSoftPillStyle}
                    />
                )}

                <ScanSalesListTour
                    isModalOpen={isOpen}
                    isBusy={isAnalyzing || isSaving}
                />
            </div>
        </div>
    );
}