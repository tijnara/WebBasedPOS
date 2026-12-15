// src/components/pos/ScanSalesListModal.jsx
import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import Link from 'next/link';
import { useQueryClient } from '@tanstack/react-query';
import { Camera, Images, ExternalLink, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { useSaveCustomerEntry } from '../../hooks/useCustomerMutations';
import { useScannedLogs } from '../../hooks/useScannedLogs';
import { useScanQuota } from '../../hooks/useScanQuota';
import { useSettings } from '../../hooks/useSettings';
import { logActivity } from '../../hooks/useActivityLogs';
import { format } from 'date-fns';
import currency from 'currency.js';
import DailyScanQuotaBadge from '../scanned-logs/DailyScanQuotaBadge';
import ScanSalesListTour from './ScanSalesListTour';
import ScanNewSheetTab from './ScanNewSheetTab';
import SavedScanImagesTab from './SavedScanImagesTab';
import {
    getManilaTodayStr,
    getManilaTimeStr,
    extractReadableErrorMessage,
    compressImage,
    dataUrlToBlob,
    matchCustomerAccount
} from './scanSalesListUtils';

export default function ScanSalesListModal({ isOpen, onClose, products = [], onSuccess }) {
    const queryClient = useQueryClient();
    const { user, addToast } = useStore();
    const saveCustomerEntry = useSaveCustomerEntry();
    const { data: businessSettings } = useSettings();
    const { data: scanQuota } = useScanQuota();
    const { data: savedLogs = [], isLoading: isLoadingLogs } = useScannedLogs();

    const targetStoreId = Number(user?.store_id) || 1;
    const modalLogo = businessSettings?.logo_url || '/seaside.png';

    const [mounted, setMounted] = useState(false);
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
    const customersRef = useRef([]);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        customersRef.current = customers;
    }, [customers]);

    useEffect(() => {
        if (!isOpen) {
            setPreviewLog(null);
            return;
        }
        if (!imagePreview && parsedItems.length === 0) {
            setDeliveryDate(getManilaTodayStr());
            setErrorMessage('');
            setModalTab('scan');
        }
    }, [isOpen]); // eslint-disable-line react-hooks/exhaustive-deps

    useEffect(() => {
        if (!isOpen) return;
        const quotaCooldown = Number(scanQuota?.cooldownSeconds) || 0;
        if (quotaCooldown > 0) {
            setCooldownSec((prev) => Math.max(prev, quotaCooldown));
        }
        if (scanQuota && !scanQuota.exhaustedByGoogle429 && scanQuota.remainingToday > 0) {
            setDailyExhaustedLocal(false);
        }
    }, [isOpen, scanQuota]);

    useEffect(() => {
        if (!isOpen || cooldownSec <= 0) return;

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
    }, [isOpen, cooldownSec > 0, queryClient]);

    useEffect(() => {
        if (!isOpen) return;
        let cancelled = false;

        const fetchCustomers = async () => {
            try {
                let query = supabase
                    .from('customers')
                    .select('id, name, credit_balance, phone, address')
                    .order('name');

                if (user?.store_id) {
                    query = query.eq('store_id', targetStoreId);
                }

                let { data, error } = await query;

                if (error && String(error.message || '').includes('store_id')) {
                    const fallback = await supabase
                        .from('customers')
                        .select('id, name, credit_balance, phone, address')
                        .order('name');
                    data = fallback.data;
                    error = fallback.error;
                }

                if (!cancelled && !error && data) {
                    customersRef.current = data;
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
    }, [isOpen, targetStoreId, user?.store_id]);

    useEffect(() => {
        if (!isOpen) return;

        const handleKeyDown = (e) => {
            if (e.key !== 'Escape') return;
            if (document.querySelector('.seaside-scan-tour-overlay-root')) return;

            if (previewLog) {
                e.preventDefault();
                e.stopPropagation();
                setPreviewLog(null);
                return;
            }

            if (!isSaving && !isAnalyzing) {
                e.preventDefault();
                e.stopPropagation();
                onClose?.();
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, [isOpen, previewLog, isSaving, isAnalyzing, onClose]);

    if (!isOpen || !mounted || typeof document === 'undefined') return null;

    const isDailyExhausted = dailyExhaustedLocal || Boolean(scanQuota?.exhaustedByGoogle429);
    const isScanBlocked = isAnalyzing || isSaving || isDailyExhausted || cooldownSec > 0;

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

    const resetDraftState = () => {
        setImagePreview(null);
        setParsedItems([]);
        setErrorMessage('');
        setPreviewLog(null);
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        e.target.value = '';

        if (isDailyExhausted) {
            const msg = `Daily scan limit reached. Quota resets at ${scanQuota?.manilaResetTime || '4:00 PM'} PHT.`;
            setErrorMessage(msg);
            addToast({ title: 'Daily Limit Reached', description: msg, variant: 'destructive' });
            return;
        }

        if (cooldownSec > 0) {
            const msg = `Please wait ${cooldownSec}s for the 1-minute speed cooldown to finish.`;
            setErrorMessage(msg);
            addToast({ title: 'Cooldown Active', description: msg, variant: 'warning' });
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
            addToast({ title: 'Image Error', description: msg, variant: 'destructive' });
        }
    };

    const processImage = async (base64String) => {
        if (!base64String) return;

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
                        price: Number(p.price) || 0
                    }))
                })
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
                addToast({
                    title: res.status === 503 ? 'AI Model Busy' : 'Scan Error',
                    description: msg,
                    variant: 'destructive'
                });
                return;
            }

            const rawData = result.data || [];
            const latestCustomers = customersRef.current;

            const enrichedData = rawData.map((item) => {
                const matched = matchCustomerAccount(item.customer_name, latestCustomers);
                return {
                    ...item,
                    customer_id: matched?.id || null,
                    matched_account_name: matched?.name || null
                };
            });

            setParsedItems(enrichedData);

            await logActivity({
                user,
                action: 'SCAN',
                entity_type: 'SCAN_LIST',
                description:
                    enrichedData.length > 0
                        ? `Scanned delivery list image on POS (${enrichedData.length} rows detected for ${deliveryDate})`
                        : 'Scanned delivery list image on POS (no readable sales rows detected)'
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            if (enrichedData.length === 0) {
                const msg = 'Could not detect clear sales rows in this photo.';
                setErrorMessage(msg);
                addToast({ title: 'No entries detected', description: msg, variant: 'warning' });
            }
        } catch (err) {
            const msg = extractReadableErrorMessage(err);
            setErrorMessage(msg);
            addToast({ title: 'Scan Error', description: msg, variant: 'destructive' });
        } finally {
            setIsAnalyzing(false);
        }
    };

    const updateItem = (index, field, value) => {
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
        setParsedItems((prev) => prev.filter((_, i) => i !== index));
    };

    const handleAddNewItem = () => {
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
                payment_method: 'Cash'
            }
        ]);
    };

    const persistScannedImage = async (targetDate, manilaIso) => {
        if (!imagePreview) return;

        let finalImageUrl = imagePreview;

        try {
            const blob = dataUrlToBlob(imagePreview);
            const storePrefix = targetStoreId > 1 ? `store_${targetStoreId}/` : '';
            const filePath = `${storePrefix}${targetDate}/${Date.now()}_${Math.random().toString(36).slice(2, 7)}.jpg`;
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
            payment_method: item.payment_method || 'Cash'
        }));

        const logPayload = {
            ...(user?.store_id ? { store_id: targetStoreId } : {}),
            image_url: finalImageUrl,
            delivery_date: targetDate,
            items_count: parsedItems.length,
            total_amount: grandTotal,
            items_snapshot: snapshot,
            scanned_by: user?.id || null,
            scanned_by_name: user?.name || 'Staff',
            created_at: manilaIso
        };

        let { error: logErr } = await supabase.from('scanned_sales_logs').insert([logPayload]);

        if (logErr && (logErr.code === 'PGRST204' || String(logErr.message || '').includes('store_id'))) {
            const { store_id, ...legacyLogPayload } = logPayload;
            const retry = await supabase.from('scanned_sales_logs').insert([legacyLogPayload]);
            logErr = retry.error;
        }

        if (logErr) {
            console.warn('Could not save scanned sheet archive:', logErr.message);
        } else {
            queryClient.invalidateQueries({ queryKey: ['scanned-sales-logs'] });
            queryClient.invalidateQueries({ queryKey: ['gemini-scan-quota'] });
        }
    };

    const handleConfirmAndRecord = async () => {
        if (user?.isDemo) {
            addToast({
                title: 'Demo Mode',
                description: 'Recording sales from scanned lists is disabled in demo mode.',
                variant: 'warning'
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
            const latestCustomers = customersRef.current;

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
                        const existingMatch = matchCustomerAccount(customerName, latestCustomers);
                        if (existingMatch) {
                            const mergeRes = await saveCustomerEntry.mutateAsync({
                                mode: 'existing',
                                existingCustomerId: existingMatch.id,
                                name: customerName,
                                linkSales: true
                            });
                            finalCustomerId = mergeRes.customerId;
                            newlyCreatedCustomers[cleanName] = mergeRes.customerId;
                        } else {
                            const newCustRes = await saveCustomerEntry.mutateAsync({
                                mode: 'new',
                                name: customerName,
                                linkSales: true
                            });
                            finalCustomerId = newCustRes.customerId;
                            newlyCreatedCustomers[cleanName] = newCustRes.customerId;
                        }
                    }
                }

                const salePayload = {
                    ...(user?.store_id ? { store_id: targetStoreId } : {}),
                    customername: customerName,
                    totalamount: total,
                    paymentmethod: item.payment_method || 'Cash',
                    status: isCredit ? 'Unpaid' : 'Completed',
                    saletimestamp: manilaIso,
                    created_by: user?.id || null
                };

                if (finalCustomerId) {
                    salePayload.customerid = finalCustomerId;
                }

                let { data: saleData, error: saleErr } = await supabase
                    .from('sales')
                    .insert([salePayload])
                    .select('id')
                    .single();

                if (saleErr && (saleErr.code === 'PGRST204' || String(saleErr.message || '').includes('store_id'))) {
                    if (String(saleErr.message || '').includes('store_id')) {
                        delete salePayload.store_id;
                    } else {
                        delete salePayload.customerid;
                    }
                    const retry = await supabase.from('sales').insert([salePayload]).select('id').single();
                    saleData = retry.data;
                    saleErr = retry.error;
                }

                if (saleErr && saleErr.code === 'PGRST204') {
                    delete salePayload.customerid;
                    delete salePayload.store_id;
                    const retry2 = await supabase.from('sales').insert([salePayload]).select('id').single();
                    saleData = retry2.data;
                    saleErr = retry2.error;
                }

                if (saleErr) throw saleErr;

                const finalProductId = item.product_id || defaultCatalogProduct?.id;
                const finalProductName = item.product_name || defaultCatalogProduct?.name || 'Water Refill';

                if (finalProductId) {
                    const { error: itemErr } = await supabase.from('sale_items').insert([
                        {
                            sale_id: saleData.id,
                            product_id: finalProductId,
                            product_name: finalProductName,
                            quantity: qty,
                            price_at_sale: unitPrice,
                            subtotal: total,
                            cost_at_sale: 0,
                            discount_amount: 0
                        }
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
                const currentCustomer = latestCustomers.find((c) => c.id === custId);
                const currentBalance = Number(currentCustomer?.credit_balance || 0);
                const newBalance = currentBalance + addedCredit;

                await supabase
                    .from('customers')
                    .update({ credit_balance: newBalance })
                    .eq('id', custId);
            }

            for (const [prodIdStr, deductQty] of Object.entries(stockDeductions)) {
                const prodId = Number(prodIdStr);
                try {
                    const { data: prodData, error: prodFetchErr } = await supabase
                        .from('products')
                        .select('*')
                        .eq('id', prodId)
                        .single();

                    if (!prodFetchErr && prodData) {
                        if (prodData.track_stock === false || prodData.is_tracked === false) continue;

                        const stockField = ['stock_quantity', 'stock', 'quantity', 'inventory', 'current_stock'].find(
                            (field) => prodData[field] !== undefined && prodData[field] !== null
                        );

                        if (stockField) {
                            const currentStock = Number(prodData[stockField]) || 0;
                            const newStock = Math.max(0, currentStock - deductQty);
                            await supabase
                                .from('products')
                                .update({ [stockField]: newStock })
                                .eq('id', prodId);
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
                addedCustomersCount > 0 ? ` • Auto-created/merged ${addedCustomersCount} customer(s)` : '';

            await logActivity({
                user,
                action: 'CREATE',
                entity_type: 'SCAN_LIST',
                description: `Recorded ${parsedItems.length} sales via Scan List (${currency(grandTotal, { symbol: '₱' }).format()} — ${cashCount} Cash, ${creditCount} Utang) for delivery date ${targetDate}${autoAddText}`
            });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });

            const formattedDeliveryDate = format(new Date(`${targetDate}T00:00:00+08:00`), 'MMM d, yyyy');
            addToast({
                title: 'Sales & Scan Image Saved',
                description: `Logged ${parsedItems.length} transactions and saved scan sheet for ${formattedDeliveryDate}!`,
                variant: 'success'
            });

            resetDraftState();
            if (onSuccess) onSuccess();
            onClose();
        } catch (err) {
            console.error('Batch save error:', err);
            addToast({ title: 'Recording Error', description: err.message, variant: 'destructive' });
        } finally {
            setIsSaving(false);
        }
    };

    return createPortal(
        <>
            <div
                className="fixed inset-0 bg-black/55 backdrop-blur-xs z-[120] flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
                onClick={() => {
                    if (!isSaving && !isAnalyzing) onClose?.();
                }}
            >
                <div
                    id="tour-scan-modal-card"
                    onClick={(e) => e.stopPropagation()}
                    className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl w-full max-w-3xl overflow-hidden animate-in fade-in zoom-in-95 duration-200 border border-slate-200 dark:border-slate-800 transition-colors"
                >
                    <div
                        style={{
                            background:
                                'linear-gradient(135deg, var(--store-accent, #059669) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.88) 100%)',
                        }}
                        className="text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shrink-0"
                    >
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center p-1.5 shadow-sm overflow-hidden shrink-0">
                                <img
                                    src={modalLogo}
                                    alt="Store Logo"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = '/logo-square.png';
                                    }}
                                    className="w-full h-full object-contain"
                                />
                            </div>
                            <div>
                                <h2 className="text-base font-bold leading-tight tracking-tight">
                                    Scan Sales Sheet / Log
                                </h2>
                                <p className="text-[11px] text-white/85 font-medium">
                                    AI extracts orders &amp; saves sheet photos automatically
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 self-end sm:self-auto ml-auto">
                            {modalTab === 'scan' && (
                                <div
                                    id="tour-scan-delivery-date"
                                    className="flex items-center gap-2 bg-black/20 hover:bg-black/25 border border-white/25 rounded-xl px-2.5 py-1 text-xs shadow-inner transition-colors"
                                >
                                    <Calendar className="w-3.5 h-3.5 text-white/85 shrink-0" />
                                    <div className="flex flex-col">
                                        <label className="text-[9px] uppercase tracking-wider font-bold text-white/80 leading-none">
                                            Delivery Date
                                        </label>
                                        <input
                                            type="date"
                                            value={deliveryDate}
                                            onChange={(e) => setDeliveryDate(e.target.value)}
                                            className="bg-transparent text-white font-bold text-xs outline-none cursor-pointer [color-scheme:dark] py-0.5"
                                        />
                                    </div>
                                </div>
                            )}

                            <button
                                type="button"
                                onClick={onClose}
                                disabled={isSaving}
                                className="text-white/85 hover:text-white text-lg font-bold p-1 leading-none transition-colors cursor-pointer"
                                title="Close modal"
                            >
                                ✕
                            </button>
                        </div>
                    </div>

                    <div
                        id="tour-scan-sub-tabs"
                        className="px-5 pt-3 pb-2.5 bg-slate-50 dark:bg-slate-850 border-b border-slate-200/80 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5"
                    >
                        <div className="flex bg-slate-200/70 dark:bg-slate-800 p-1 rounded-xl">
                            <button
                                type="button"
                                onClick={() => setModalTab('scan')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    modalTab === 'scan'
                                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <Camera
                                    className="w-3.5 h-3.5"
                                    style={{ color: 'var(--store-accent, #059669)' }}
                                />
                                <span>Scan New Sheet</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setModalTab('history')}
                                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                                    modalTab === 'history'
                                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                                }`}
                            >
                                <Images
                                    className="w-3.5 h-3.5"
                                    style={{ color: 'var(--store-accent, #059669)' }}
                                />
                                <span>Saved Scan Images ({savedLogs.length})</span>
                            </button>
                        </div>

                        <div className="flex items-center gap-2.5 ml-auto">
                            <DailyScanQuotaBadge variant="compact" />

                            <Link
                                href="/scanned-logs"
                                onClick={onClose}
                                style={{ color: 'var(--store-accent-text, var(--store-accent, #059669))' }}
                                className="text-xs font-bold hover:underline flex items-center gap-1 shrink-0"
                            >
                                <span className="hidden sm:inline">Open Full Archive</span>
                                <span className="sm:hidden">Archive</span>
                                <ExternalLink className="w-3 h-3" />
                            </Link>
                        </div>
                    </div>

                    {modalTab === 'scan' && (
                        <ScanNewSheetTab
                            modalLogo={modalLogo}
                            isDailyExhausted={isDailyExhausted}
                            cooldownSec={cooldownSec}
                            scanQuota={scanQuota}
                            errorMessage={errorMessage}
                            imagePreview={imagePreview}
                            isScanBlocked={isScanBlocked}
                            isAnalyzing={isAnalyzing}
                            isSaving={isSaving}
                            parsedItems={parsedItems}
                            customers={customers}
                            products={products}
                            grandTotal={grandTotal}
                            totalCreditAmount={totalCreditAmount}
                            tenantPrimaryBtnStyle={tenantPrimaryBtnStyle}
                            tenantSoftPillStyle={tenantSoftPillStyle}
                            cameraInputRef={cameraInputRef}
                            uploadInputRef={uploadInputRef}
                            onFileChange={handleFileChange}
                            onRetryScan={() => processImage(imagePreview)}
                            onClearImage={() => {
                                setImagePreview(null);
                                setParsedItems([]);
                                setErrorMessage('');
                            }}
                            onUpdateItem={updateItem}
                            onRemoveItem={removeItem}
                            onAddNewItem={handleAddNewItem}
                            onConfirmAndRecord={handleConfirmAndRecord}
                            onClose={onClose}
                        />
                    )}

                    {modalTab === 'history' && (
                        <SavedScanImagesTab
                            savedLogs={savedLogs}
                            isLoadingLogs={isLoadingLogs}
                            previewLog={previewLog}
                            setPreviewLog={setPreviewLog}
                            tenantSoftPillStyle={tenantSoftPillStyle}
                        />
                    )}
                </div>
            </div>

            <ScanSalesListTour
                isModalOpen={isOpen}
                isBusy={isAnalyzing || isSaving || Boolean(previewLog)}
            />
        </>,
        document.body
    );
}