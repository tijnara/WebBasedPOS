// src/hooks/usePOSCheckout.js
import { useState } from 'react';
import { useStore } from '../store/useStore';
import currency from 'currency.js';
import { SALE_TIMESTAMP_TOLERANCE_MS } from '../config/constants';

const DEMO_STORE_ID = 900001;

export const getLocalDateString = () => {
    const formatter = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila' });
    return formatter.format(new Date());
};

export const getLocalTimeString = () => {
    const formatter = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Manila',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
    });
    return formatter.format(new Date());
};

export function usePOSCheckout({
                                   subtotal,
                                   selectedCustomer,
                                   createSaleMutation,
                                   handleSetSelectedCustomer,
                                   setLastCustomer,
                                   closePaymentModal,
                                   setSearchTerm,
                               }) {
    const currentSale = useStore((s) => s.currentSale);
    const clearSale = useStore((s) => s.clearSale);
    const addToast = useStore((s) => s.addToast);
    const user = useStore((s) => s.user);

    const [paymentMethod, setPaymentMethod] = useState('Cash');
    const [amountReceived, setAmountReceived] = useState('');
    const [saleDate, setSaleDate] = useState(getLocalDateString());
    const [saleTime, setSaleTime] = useState(getLocalTimeString());

    const handleFinalizeSale = async () => {
        const liveUser = useStore.getState()?.user || user;

        // Upfront Demo Sandbox block: zero mutations, zero localStorage writes, zero transactions recorded
        if (
            !liveUser ||
            liveUser.isDemo ||
            Number(liveUser.store_id) === DEMO_STORE_ID
        ) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description:
                    'Checkout is disabled in the Demo Sandbox. No sales, receipts, or stock deductions are recorded.',
                variant: 'warning',
            });
            closePaymentModal?.();
            return;
        }

        const resolvedStoreId = Number(liveUser.store_id);
        if (!Number.isFinite(resolvedStoreId) || resolvedStoreId <= 0) {
            addToast?.({
                title: 'Invalid Store Workspace',
                description: 'Please sign in again to process POS transactions.',
                variant: 'destructive',
            });
            return;
        }

        if (
            selectedCustomer?.store_id &&
            Number(selectedCustomer.store_id) !== resolvedStoreId
        ) {
            addToast?.({
                title: 'Customer Mismatch',
                description: 'Selected customer belongs to a different store workspace.',
                variant: 'destructive',
            });
            return;
        }

        const rawCartEntries = Object.values(currentSale || {});
        if (rawCartEntries.length === 0) {
            addToast?.({
                title: 'Cart is Empty',
                description: 'Add at least one item before charging an order.',
                variant: 'warning',
            });
            return;
        }

        if (paymentMethod === 'Charge' && !selectedCustomer) {
            addToast?.({
                title: 'Customer Required',
                description: 'Please select a customer for Charge transactions.',
                variant: 'warning',
            });
            return;
        }

        const items = rawCartEntries.map((i) => {
            const candidateId = i.productId ?? i.id;
            const isCustom = Boolean(
                i.is_custom ||
                !candidateId ||
                Number.isNaN(Number(candidateId)) ||
                String(candidateId).startsWith('custom_') ||
                String(i.id || '').startsWith('custom_')
            );

            return {
                productId: isCustom ? null : Number(candidateId),
                productName: i.name,
                quantity: i.quantity,
                priceAtSale: i.price,
                cost_at_sale: i.cost || 0,
                subtotal: currency(i.price).multiply(i.quantity).value,
                basePrice: i.basePrice ?? i.price,
                note: i.note || null,
                is_custom: isCustom,
                track_stock: isCustom ? false : i.track_stock !== false,
            };
        });

        const received = currency(amountReceived || 0).value;
        const changeCalculated = currency(received).subtract(subtotal).value;

        try {
            const now = new Date();
            const cleanDate = /^\d{4}-\d{2}-\d{2}$/.test(String(saleDate || '').trim())
                ? String(saleDate).trim()
                : getLocalDateString();
            const cleanTime = /^\d{2}:\d{2}$/.test(String(saleTime || '').trim())
                ? String(saleTime).trim()
                : getLocalTimeString();

            const constructedDate = new Date(`${cleanDate}T${cleanTime}:00+08:00`);
            const toleranceMs = Number(SALE_TIMESTAMP_TOLERANCE_MS) || 300000;

            let finalSaleTimestamp;
            if (
                Number.isNaN(constructedDate.getTime()) ||
                Math.abs(now.getTime() - constructedDate.getTime()) < toleranceMs
            ) {
                finalSaleTimestamp = now.toISOString();
            } else {
                finalSaleTimestamp = constructedDate.toISOString();
            }

            const numericStaffId =
                typeof liveUser.id === 'number'
                    ? liveUser.id
                    : /^\d+$/.test(String(liveUser.id || ''))
                        ? Number(liveUser.id)
                        : null;

            const payload = {
                store_id: resolvedStoreId,
                saleTimestamp: finalSaleTimestamp,
                totalAmount: subtotal,
                customerId: selectedCustomer?.id || null,
                customerName: selectedCustomer?.name || 'Walk-in',
                items,
                status: 'Completed',
                paymentMethod,
                amountReceived: received,
                changeGiven: Math.max(0, changeCalculated),
                created_by: numericStaffId,
            };

            await createSaleMutation.mutateAsync(payload);
            addToast?.({
                title: 'Sale Completed',
                description: 'Transaction recorded successfully.',
                variant: 'success',
            });
            clearSale?.();
            handleSetSelectedCustomer?.(null);
            setLastCustomer?.(selectedCustomer);

            try {
                // Tenant-scoped storage key prevents customer details from leaking across stores
                const scopedKey = `lastCustomer_store_${resolvedStoreId}`;
                if (selectedCustomer) {
                    localStorage.setItem(scopedKey, JSON.stringify(selectedCustomer));
                } else {
                    localStorage.removeItem(scopedKey);
                }
            } catch {
                // Ignore storage errors
            }

            setAmountReceived('');
            setPaymentMethod('Cash');
            setSearchTerm?.('');
            closePaymentModal?.();
        } catch (e) {
            addToast?.({
                title: 'Checkout Error',
                description: e.message,
                variant: 'destructive',
            });
        }
    };

    return {
        paymentMethod,
        setPaymentMethod,
        amountReceived,
        setAmountReceived,
        saleDate,
        setSaleDate,
        saleTime,
        setSaleTime,
        handleFinalizeSale,
    };
}