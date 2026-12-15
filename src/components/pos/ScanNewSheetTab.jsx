// src/components/pos/ScanNewSheetTab.jsx
import React from 'react';
import {
    Camera,
    Trash2,
    Check,
    Loader2,
    FileImage,
    Plus,
    UserCheck,
    UserPlus,
    RotateCw,
    Ban,
    AlertTriangle,
    Clock
} from 'lucide-react';
import currency from 'currency.js';

export default function ScanNewSheetTab({
                                            modalLogo,
                                            isDailyExhausted,
                                            cooldownSec,
                                            scanQuota,
                                            errorMessage,
                                            imagePreview,
                                            isScanBlocked,
                                            isAnalyzing,
                                            isSaving,
                                            parsedItems,
                                            customers,
                                            products,
                                            grandTotal,
                                            totalCreditAmount,
                                            tenantPrimaryBtnStyle,
                                            tenantSoftPillStyle,
                                            cameraInputRef,
                                            uploadInputRef,
                                            onFileChange,
                                            onRetryScan,
                                            onClearImage,
                                            onUpdateItem,
                                            onRemoveItem,
                                            onAddNewItem,
                                            onConfirmAndRecord,
                                            onClose
                                        }) {
    return (
        <>
            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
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
                    <div
                        id="tour-scan-capture-zone"
                        className={`border-2 border-dashed rounded-2xl p-6 sm:p-8 text-center transition-colors ${
                            isScanBlocked
                                ? 'border-slate-200 dark:border-slate-800 bg-slate-100/60 dark:bg-slate-800/30 opacity-80'
                                : 'border-slate-200 dark:border-slate-700 bg-slate-50/50 dark:bg-slate-800/50'
                        }`}
                    >
                        <input
                            ref={cameraInputRef}
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="hidden"
                            disabled={isScanBlocked}
                            onChange={onFileChange}
                        />
                        <input
                            ref={uploadInputRef}
                            type="file"
                            accept="image/*"
                            className="hidden"
                            disabled={isScanBlocked}
                            onChange={onFileChange}
                        />

                        <div className="w-16 h-16 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center mx-auto mb-3 shadow-sm border border-slate-100 dark:border-slate-700 p-2 overflow-hidden">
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
                        <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">
                            Scan or Upload Delivery Log
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 max-w-sm mx-auto">
                            Point your camera at a notebook list or upload a photo to auto-record orders, sync inventory, and archive the sheet image.
                        </p>

                        <div className="flex flex-col sm:flex-row justify-center gap-3">
                            <button
                                type="button"
                                disabled={isScanBlocked}
                                onClick={() => cameraInputRef.current?.click()}
                                style={!isScanBlocked ? tenantPrimaryBtnStyle : undefined}
                                className="px-4 py-2.5 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm hover:brightness-95 transition-all active:scale-95 cursor-pointer"
                            >
                                <Camera className="w-4 h-4" />
                                <span>
                                    {cooldownSec > 0
                                        ? `Wait ${cooldownSec}s...`
                                        : isDailyExhausted
                                            ? 'Daily Limit Reached'
                                            : 'Take Photo'}
                                </span>
                            </button>
                            <button
                                type="button"
                                disabled={isScanBlocked}
                                onClick={() => uploadInputRef.current?.click()}
                                className="px-4 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed text-slate-700 dark:text-slate-200 text-xs font-bold rounded-xl flex items-center justify-center gap-2 shadow-sm transition-all active:scale-95 cursor-pointer"
                            >
                                <FileImage
                                    className="w-4 h-4"
                                    style={{ color: 'var(--store-accent, #059669)' }}
                                />
                                <span>
                                    {cooldownSec > 0 ? `Locked (${cooldownSec}s)` : 'Upload Image'}
                                </span>
                            </button>
                        </div>
                    </div>
                )}

                {imagePreview && (
                    <div className="flex flex-wrap items-center justify-between gap-2.5 bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-xl p-3">
                        <div className="flex items-center gap-3 min-w-0">
                            <img
                                src={imagePreview}
                                alt="Log preview"
                                className="w-12 h-12 object-cover rounded-lg border border-slate-200 dark:border-slate-700 shrink-0"
                            />
                            <div className="min-w-0">
                                <p className="text-xs font-bold text-slate-800 dark:text-slate-100 truncate">
                                    {isAnalyzing
                                        ? 'Analyzing photo...'
                                        : parsedItems.length > 0
                                            ? `Extracted ${parsedItems.length} transactions`
                                            : 'Photo ready to scan'}
                                </p>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                                    {isAnalyzing
                                        ? 'Reading handwriting & linking customer accounts'
                                        : parsedItems.length > 0
                                            ? 'Photo will be saved to Scanned Logs upon confirmation'
                                            : cooldownSec > 0
                                                ? `Cooldown active — you can retry this photo in ${cooldownSec}s`
                                                : 'Tap Retry Scan to re-analyze without taking a new photo'}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2 ml-auto shrink-0">
                            {!isAnalyzing && parsedItems.length === 0 && !isDailyExhausted && (
                                <button
                                    type="button"
                                    disabled={cooldownSec > 0 || isSaving}
                                    onClick={onRetryScan}
                                    style={cooldownSec <= 0 ? tenantSoftPillStyle : undefined}
                                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg border disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                                >
                                    <RotateCw className="w-3.5 h-3.5" />
                                    <span>
                                        {cooldownSec > 0 ? `Retry in ${cooldownSec}s` : 'Retry Scan'}
                                    </span>
                                </button>
                            )}

                            <button
                                type="button"
                                disabled={isAnalyzing || isSaving}
                                onClick={onClearImage}
                                className="text-xs text-slate-500 hover:text-rose-600 dark:hover:text-rose-400 font-bold px-2 py-1 transition-colors cursor-pointer"
                            >
                                Retake
                            </button>
                        </div>
                    </div>
                )}

                {isAnalyzing && (
                    <div className="py-12 flex flex-col items-center justify-center text-center space-y-3">
                        <Loader2
                            className="w-8 h-8 animate-spin"
                            style={{ color: 'var(--store-accent, #059669)' }}
                        />
                        <p className="text-sm font-bold text-slate-700 dark:text-slate-200">
                            AI is parsing the delivery log...
                        </p>
                        <p className="text-xs text-slate-400 dark:text-slate-500">
                            Transcribing names, matching products &amp; checking registered customers
                        </p>
                    </div>
                )}

                {!isAnalyzing && parsedItems.length > 0 && (
                    <div className="space-y-3 animate-in fade-in duration-200">
                        <div className="flex flex-wrap items-center justify-between text-xs text-slate-500 dark:text-slate-400 px-1 gap-2">
                            <span className="font-bold uppercase tracking-wider">Review &amp; Edit Items</span>
                            <div className="flex items-center gap-3">
                                {totalCreditAmount > 0 && (
                                    <span className="text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/50 px-2 py-0.5 rounded-md font-semibold">
                                        Utang: <strong>{currency(totalCreditAmount, { symbol: '₱' }).format()}</strong>
                                    </span>
                                )}
                                <span>
                                    Total:{' '}
                                    <strong
                                        style={{ color: 'var(--store-accent-text, var(--store-accent, #047857))' }}
                                        className="font-bold text-sm"
                                    >
                                        {currency(grandTotal, { symbol: '₱' }).format()}
                                    </strong>
                                </span>
                            </div>
                        </div>

                        <div className="border border-slate-200 dark:border-slate-700 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                            {parsedItems.map((item, idx) => {
                                const isCredit = item.payment_method === 'Credit';
                                const isUnlinkedNewCustomer =
                                    !item.customer_id &&
                                    item.customer_name &&
                                    item.customer_name.toLowerCase() !== 'walk-in' &&
                                    item.customer_name !== '';

                                return (
                                    <div
                                        key={idx}
                                        className="p-3 flex flex-wrap sm:flex-nowrap items-center gap-2.5 hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors"
                                    >
                                        <div className="w-6 h-6 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px] font-bold flex items-center justify-center shrink-0 border border-slate-200 dark:border-slate-700 shadow-2xs">
                                            {idx + 1}
                                        </div>

                                        <div className="flex-1 min-w-[150px]">
                                            <div className="flex items-center justify-between mb-0.5">
                                                <label className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider">
                                                    Customer
                                                </label>
                                                {item.customer_id ? (
                                                    <span
                                                        style={{ color: 'var(--store-accent-text, var(--store-accent, #059669))' }}
                                                        className="text-[9px] font-bold flex items-center gap-0.5"
                                                    >
                                                        <UserCheck className="w-3 h-3" /> Linked
                                                    </span>
                                                ) : isUnlinkedNewCustomer ? (
                                                    <span className="text-[9px] text-blue-500 dark:text-blue-400 font-bold flex items-center gap-0.5">
                                                        <UserPlus className="w-3 h-3" /> Auto-Add
                                                    </span>
                                                ) : null}
                                            </div>
                                            <input
                                                type="text"
                                                value={item.customer_name}
                                                onChange={(e) => onUpdateItem(idx, 'customer_name', e.target.value)}
                                                placeholder="Name on paper"
                                                className="w-full text-xs font-bold text-slate-800 dark:text-slate-100 bg-transparent border-b border-slate-200 dark:border-slate-700 outline-none pb-0.5 placeholder:font-normal"
                                            />
                                            <select
                                                value={item.customer_id || ''}
                                                onChange={(e) => onUpdateItem(idx, 'customer_id', e.target.value)}
                                                className="w-full text-[10px] mt-1 text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded px-1.5 py-0.5 outline-none truncate cursor-pointer"
                                            >
                                                <option value="" className="bg-white dark:bg-slate-900 font-bold text-slate-800 dark:text-white">
                                                    {isUnlinkedNewCustomer
                                                        ? '✨ [+ Create New Customer]'
                                                        : '-- Unlinked / Walk-in --'}
                                                </option>
                                                <optgroup label="🔗 Merge / Link to Existing:">
                                                    {customers.map((c) => (
                                                        <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900">
                                                            {c.name} {Number(c.credit_balance) > 0 ? `(Debt: ₱${c.credit_balance})` : ''}
                                                        </option>
                                                    ))}
                                                </optgroup>
                                            </select>
                                        </div>

                                        <div className="w-36 min-w-[120px]">
                                            <label className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider block mb-0.5">
                                                Product
                                            </label>
                                            <select
                                                value={item.product_id || ''}
                                                onChange={(e) => {
                                                    const pid = parseInt(e.target.value, 10);
                                                    const prod = products.find((p) => p.id === pid);
                                                    if (prod) {
                                                        onUpdateItem(idx, 'product_id', prod.id);
                                                        onUpdateItem(idx, 'product_name', prod.name);
                                                        onUpdateItem(idx, 'unit_price', Number(prod.price) || 0);
                                                    }
                                                }}
                                                className="w-full text-xs font-semibold text-slate-700 dark:text-slate-200 bg-transparent border-b border-slate-200 dark:border-slate-700 outline-none pb-0.5 truncate cursor-pointer"
                                            >
                                                {products.map((p) => (
                                                    <option key={p.id} value={p.id} className="bg-white dark:bg-slate-900">
                                                        {p.name}
                                                    </option>
                                                ))}
                                            </select>
                                        </div>

                                        <div className="w-14 text-center">
                                            <label className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider block mb-0.5">
                                                Qty
                                            </label>
                                            <input
                                                type="number"
                                                min="1"
                                                value={item.quantity}
                                                onChange={(e) => onUpdateItem(idx, 'quantity', e.target.value)}
                                                className="w-full text-xs font-black text-slate-800 dark:text-slate-100 text-center bg-slate-50 dark:bg-slate-800 rounded py-1 border border-slate-200 dark:border-slate-700 outline-none"
                                            />
                                        </div>

                                        <div className="w-20 text-center">
                                            <label className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider block mb-0.5">
                                                Payment
                                            </label>
                                            <button
                                                type="button"
                                                onClick={() => onUpdateItem(idx, 'payment_method', isCredit ? 'Cash' : 'Credit')}
                                                style={!isCredit ? tenantSoftPillStyle : undefined}
                                                className={`w-full text-[10px] font-bold py-1 px-1.5 rounded-lg border transition-all cursor-pointer ${
                                                    isCredit
                                                        ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 border-amber-300 dark:border-amber-800/60 hover:bg-amber-200 dark:hover:bg-amber-950'
                                                        : 'hover:brightness-95'
                                                }`}
                                            >
                                                {isCredit ? 'Utang' : 'Cash (pd)'}
                                            </button>
                                        </div>

                                        <div className="w-16 text-right pr-1">
                                            <label className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider block mb-0.5">
                                                Total
                                            </label>
                                            <span
                                                style={
                                                    !isCredit
                                                        ? { color: 'var(--store-accent-text, var(--store-accent, #059669))' }
                                                        : undefined
                                                }
                                                className={`text-xs font-black font-mono ${isCredit ? 'text-amber-700 dark:text-amber-400' : ''}`}
                                            >
                                                ₱{Number(item.total_amount || 0).toFixed(0)}
                                            </span>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => onRemoveItem(idx)}
                                            className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors ml-1 cursor-pointer"
                                            title="Remove entry"
                                        >
                                            <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex justify-end pt-1">
                            <button
                                type="button"
                                onClick={onAddNewItem}
                                style={tenantSoftPillStyle}
                                className="text-xs font-bold hover:brightness-95 border px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all active:scale-95 shadow-2xs cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5" /> Add Customer Row
                            </button>
                        </div>
                    </div>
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
                    onClick={onConfirmAndRecord}
                    disabled={isSaving || isAnalyzing || parsedItems.length === 0}
                    style={
                        !isSaving && !isAnalyzing && parsedItems.length > 0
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
                            <Check className="w-4 h-4" /> Save {parsedItems.length} Sales (
                            {currency(grandTotal, { symbol: '₱' }).format()})
                        </>
                    )}
                </button>
            </div>
        </>
    );
}