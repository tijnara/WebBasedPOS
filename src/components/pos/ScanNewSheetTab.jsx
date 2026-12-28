// src/components/pos/ScanNewSheetTab.jsx
import React, { useState } from 'react';
import {
    Camera,
    Trash2,
    Check,
    Loader2,
    FileImage,
    Plus,
    Minus,
    UserCheck,
    UserPlus,
    RotateCw,
    Ban,
    AlertTriangle,
    Clock,
    Eye,
    EyeOff,
    Sparkles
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
                                            parsedItems = [],
                                            customers = [],
                                            products = [],
                                            grandTotal = 0,
                                            totalCreditAmount = 0,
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
    const [isDragging, setIsDragging] = useState(false);
    const [showFullSheet, setShowFullSheet] = useState(false);

    const cashTotal = Math.max(0, Number(grandTotal || 0) - Number(totalCreditAmount || 0));
    const hasItems = parsedItems.length > 0;

    const handleDragOver = (e) => {
        e.preventDefault();
        e.stopPropagation();
        if (!isScanBlocked && !isDragging) {
            setIsDragging(true);
        }
    };

    const handleDragLeave = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsDragging(false);
        if (isScanBlocked) return;

        const droppedFiles = e.dataTransfer?.files;
        if (droppedFiles && droppedFiles.length > 0) {
            onFileChange?.({ target: { files: droppedFiles, value: '' } });
        }
    };

    const stepQuantity = (idx, currentQty, delta) => {
        const parsed = parseInt(currentQty, 10);
        const base = Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
        const next = Math.max(1, base + delta);
        onUpdateItem(idx, 'quantity', String(next));
    };

    return (
        <div className="flex flex-col bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
            <div className="p-4 sm:p-5 space-y-4 max-h-[68vh] overflow-y-auto modal-scrollbar">
                {/* Daily Quota Exhausted Banner */}
                {isDailyExhausted && (
                    <div className="p-3.5 bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/70 rounded-2xl text-xs text-rose-800 dark:text-rose-200 flex items-start gap-3 shadow-2xs">
                        <div className="w-8 h-8 rounded-xl bg-rose-100 dark:bg-rose-900/60 flex items-center justify-center shrink-0">
                            <Ban className="w-4 h-4 text-rose-600 dark:text-rose-300" />
                        </div>
                        <div className="space-y-0.5 min-w-0">
                            <p className="font-extrabold text-rose-900 dark:text-rose-100">
                                Daily Gemini Scan Limit Reached
                            </p>
                            <p className="text-[11px] text-rose-700/90 dark:text-rose-300/90 leading-relaxed">
                                All daily AI scan uploads have been used. New uploads unlock at{' '}
                                <strong>{scanQuota?.manilaResetTime || '4:00 PM'} PHT</strong>
                                {scanQuota?.countdownText ? ` (in ${scanQuota.countdownText})` : ''}.
                            </p>
                        </div>
                    </div>
                )}

                {/* Per-Minute Cooldown Banner */}
                {!isDailyExhausted && cooldownSec > 0 && (
                    <div className="p-3.5 bg-amber-50 dark:bg-amber-950/45 border border-amber-200 dark:border-amber-800/70 rounded-2xl text-xs text-amber-900 dark:text-amber-200 flex items-center justify-between gap-3 shadow-2xs">
                        <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-xl bg-amber-100 dark:bg-amber-900/50 flex items-center justify-center shrink-0">
                                <Clock className="w-4 h-4 text-amber-600 dark:text-amber-300 animate-pulse" />
                            </div>
                            <div className="min-w-0">
                                <p className="font-extrabold">1-Minute Scan Cooldown Active</p>
                                <p className="text-[11px] text-amber-700 dark:text-amber-300/90 truncate">
                                    Next photo upload unlocks automatically when the timer finishes.
                                </p>
                            </div>
                        </div>
                        <span className="px-3 py-1 rounded-xl bg-amber-500/15 border border-amber-500/35 font-mono font-black text-sm text-amber-800 dark:text-amber-300 shrink-0">
                            {cooldownSec}s
                        </span>
                    </div>
                )}

                {/* Error Alert */}
                {errorMessage && !isDailyExhausted && cooldownSec <= 0 && (
                    <div className="p-3.5 bg-rose-50 dark:bg-rose-950/45 border border-rose-200 dark:border-rose-800/70 rounded-2xl text-xs text-rose-700 dark:text-rose-300 flex items-start gap-2.5">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
                        <span className="font-semibold leading-relaxed">{errorMessage}</span>
                    </div>
                )}

                {/* Empty Capture / Dropzone */}
                {!imagePreview && (
                    <div
                        id="tour-scan-capture-zone"
                        onDragOver={handleDragOver}
                        onDragLeave={handleDragLeave}
                        onDrop={handleDrop}
                        className={`relative rounded-2xl border-2 border-dashed p-6 sm:p-8 text-center transition-all duration-200 ${
                            isScanBlocked
                                ? 'border-slate-200 dark:border-slate-800 bg-slate-100/70 dark:bg-slate-900/40 opacity-75'
                                : isDragging
                                    ? 'border-[#8DB600] bg-lime-50/70 dark:bg-lime-950/25 scale-[0.995]'
                                    : 'border-slate-300/90 dark:border-slate-700/90 bg-slate-50/80 dark:bg-slate-900/70 hover:border-emerald-500/60 dark:hover:border-lime-400/50'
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

                        <div className="relative w-16 h-16 mx-auto mb-3.5">
                            <div className="absolute inset-0 rounded-2xl bg-emerald-500/15 dark:bg-lime-400/10 blur-md" />
                            <div className="relative w-16 h-16 bg-white dark:bg-slate-800 rounded-2xl flex items-center justify-center shadow-md border border-slate-200/80 dark:border-slate-700 p-2.5 overflow-hidden">
                                <img
                                    src={modalLogo}
                                    alt="Store Logo"
                                    onError={(e) => {
                                        e.currentTarget.onerror = null;
                                        e.currentTarget.src = '/seaside.png';
                                    }}
                                    className="w-full h-full object-contain"
                                />
                            </div>
                        </div>

                        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-lime-300 border border-emerald-200/80 dark:border-emerald-800/60 mb-2">
                            <Sparkles className="w-3 h-3" />
                            <span>AI Vision OCR</span>
                        </div>

                        <h3 className="font-black text-slate-900 dark:text-white text-base sm:text-lg tracking-tight">
                            Scan or Upload Delivery Log
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 mb-5 max-w-md mx-auto leading-relaxed">
                            Snap a clear photo of your handwritten notebook or drop an image here to auto-extract orders, match customer accounts, and archive the sheet.
                        </p>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-center gap-2.5 max-w-md mx-auto">
                            <button
                                type="button"
                                disabled={isScanBlocked}
                                onClick={() => cameraInputRef.current?.click()}
                                style={!isScanBlocked ? tenantPrimaryBtnStyle : undefined}
                                className="flex-1 h-11 px-5 disabled:bg-slate-300 dark:disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-extrabold rounded-xl flex items-center justify-center gap-2 shadow-md hover:brightness-105 transition-all active:scale-95 cursor-pointer"
                            >
                                <Camera className="w-4 h-4 shrink-0" />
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
                                className="flex-1 h-11 px-5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-700/90 hover:border-slate-300 dark:hover:border-slate-600 disabled:opacity-50 disabled:cursor-not-allowed text-slate-800 dark:text-slate-100 text-xs sm:text-sm font-bold rounded-xl flex items-center justify-center gap-2 shadow-2xs transition-all active:scale-95 cursor-pointer"
                            >
                                <FileImage className="w-4 h-4 text-emerald-600 dark:text-lime-400 shrink-0" />
                                <span>
                                    {cooldownSec > 0 ? `Locked (${cooldownSec}s)` : 'Upload Image'}
                                </span>
                            </button>
                        </div>

                        <div className="mt-4 pt-3.5 border-t border-slate-200/70 dark:border-slate-800/80 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-slate-400 dark:text-slate-500">
                            <span>Supports JPG, PNG &amp; HEIC photos</span>
                            {!hasItems && onAddNewItem && (
                                <>
                                    <span className="hidden sm:inline">•</span>
                                    <button
                                        type="button"
                                        onClick={onAddNewItem}
                                        className="font-bold text-emerald-700 dark:text-lime-400 hover:underline inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <Plus className="w-3 h-3" />
                                        <span>Or encode rows manually</span>
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                )}

                {/* Uploaded Image Header & Collapsible Full Preview */}
                {imagePreview && (
                    <div className="rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 overflow-hidden shadow-2xs">
                        <div className="p-3 flex flex-wrap items-center justify-between gap-3">
                            <div className="flex items-center gap-3 min-w-0 flex-1">
                                <button
                                    type="button"
                                    onClick={() => setShowFullSheet((prev) => !prev)}
                                    className="relative w-12 h-12 rounded-xl overflow-hidden border border-slate-200 dark:border-slate-700 shrink-0 group cursor-pointer"
                                    title="Toggle full sheet preview"
                                >
                                    <img
                                        src={imagePreview}
                                        alt="Log preview"
                                        className="w-full h-full object-cover group-hover:scale-105 transition-transform"
                                    />
                                    <span className="absolute inset-0 bg-slate-950/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition-opacity">
                                        {showFullSheet ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                    </span>
                                </button>

                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <p className="text-xs sm:text-sm font-extrabold text-slate-900 dark:text-slate-100 truncate">
                                            {isAnalyzing
                                                ? 'Analyzing delivery sheet...'
                                                : hasItems
                                                    ? `Extracted ${parsedItems.length} ${parsedItems.length === 1 ? 'transaction' : 'transactions'}`
                                                    : 'Photo ready to scan'}
                                        </p>
                                    </div>
                                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
                                        {isAnalyzing
                                            ? 'Reading handwriting & matching registered customers'
                                            : hasItems
                                                ? 'Verify rows below — sheet image archives on save'
                                                : cooldownSec > 0
                                                    ? `Cooldown active — retry unlocks in ${cooldownSec}s`
                                                    : 'Tap Retry Scan to re-analyze this photo'}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 ml-auto shrink-0">
                                <button
                                    type="button"
                                    onClick={() => setShowFullSheet((prev) => !prev)}
                                    className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                                >
                                    {showFullSheet ? (
                                        <>
                                            <EyeOff className="w-3.5 h-3.5" />
                                            <span>Hide Sheet</span>
                                        </>
                                    ) : (
                                        <>
                                            <Eye className="w-3.5 h-3.5" />
                                            <span>View Sheet</span>
                                        </>
                                    )}
                                </button>

                                {!isAnalyzing && !hasItems && !isDailyExhausted && (
                                    <button
                                        type="button"
                                        disabled={cooldownSec > 0 || isSaving}
                                        onClick={onRetryScan}
                                        style={cooldownSec <= 0 ? tenantSoftPillStyle : undefined}
                                        className="inline-flex items-center gap-1.5 text-[11px] font-bold px-3 py-1.5 rounded-lg border border-emerald-300 dark:border-lime-500/40 bg-emerald-50 dark:bg-lime-950/40 text-emerald-800 dark:text-lime-300 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                                    >
                                        <RotateCw className="w-3.5 h-3.5" />
                                        <span>
                                            {cooldownSec > 0 ? `Retry (${cooldownSec}s)` : 'Retry Scan'}
                                        </span>
                                    </button>
                                )}

                                <button
                                    type="button"
                                    disabled={isAnalyzing || isSaving}
                                    onClick={() => {
                                        setShowFullSheet(false);
                                        onClearImage?.();
                                    }}
                                    className="text-[11px] text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 font-bold px-2.5 py-1.5 rounded-lg border border-transparent hover:border-rose-200 dark:hover:border-rose-800/60 disabled:opacity-40 transition-colors cursor-pointer"
                                >
                                    Retake
                                </button>
                            </div>
                        </div>

                        {showFullSheet && (
                            <div className="p-3 bg-slate-900/95 border-t border-slate-200 dark:border-slate-800 flex justify-center">
                                <img
                                    src={imagePreview}
                                    alt="Full scanned delivery sheet"
                                    className="max-h-64 w-auto object-contain rounded-lg border border-white/10"
                                />
                            </div>
                        )}
                    </div>
                )}

                {/* AI Loading State */}
                {isAnalyzing && (
                    <div className="py-10 px-4 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-900/50 flex flex-col items-center justify-center text-center space-y-3">
                        <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 dark:bg-lime-400/10 border border-emerald-500/20 dark:border-lime-400/20 flex items-center justify-center">
                            <Loader2 className="w-6 h-6 animate-spin text-emerald-600 dark:text-lime-400" />
                        </div>
                        <div className="space-y-1">
                            <p className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                                AI is parsing the delivery log...
                            </p>
                            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-xs mx-auto">
                                Transcribing handwritten names, matching products, and linking customer balances.
                            </p>
                        </div>
                    </div>
                )}

                {/* Extracted / Manual Rows Editor */}
                {!isAnalyzing && hasItems && (
                    <div className="space-y-3 animate-in fade-in duration-200">
                        {/* Summary & Quick Add Strip */}
                        <div className="p-3 rounded-2xl bg-slate-50 dark:bg-slate-900/90 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2.5">
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                                    Review Items ({parsedItems.length})
                                </span>
                                <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-800/60 font-mono">
                                    Cash: {currency(cashTotal, { symbol: '₱' }).format()}
                                </span>
                                {totalCreditAmount > 0 && (
                                    <span className="px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 font-mono">
                                        Utang: {currency(totalCreditAmount, { symbol: '₱' }).format()}
                                    </span>
                                )}
                            </div>

                            <div className="flex items-center gap-2.5 ml-auto">
                                <div className="text-right">
                                    <span className="text-[10px] uppercase font-bold text-slate-400 block leading-none">
                                        Sheet Total
                                    </span>
                                    <strong className="text-sm font-black font-mono text-emerald-700 dark:text-lime-400">
                                        {currency(grandTotal, { symbol: '₱' }).format()}
                                    </strong>
                                </div>

                                <button
                                    type="button"
                                    onClick={onAddNewItem}
                                    className="h-8 px-2.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-[#8DB600] dark:hover:border-lime-400 text-slate-800 dark:text-slate-100 text-[11px] font-bold inline-flex items-center gap-1 shadow-2xs active:scale-95 transition-all cursor-pointer"
                                >
                                    <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-lime-400" />
                                    <span>Add Row</span>
                                </button>
                            </div>
                        </div>

                        {/* Transaction Cards */}
                        <div className="space-y-2.5">
                            {parsedItems.map((item, idx) => {
                                const isCredit = item.payment_method === 'Credit';
                                const isUnlinkedNewCustomer =
                                    !item.customer_id &&
                                    item.customer_name &&
                                    item.customer_name.trim().toLowerCase() !== 'walk-in' &&
                                    item.customer_name.trim() !== '';

                                return (
                                    <div
                                        key={idx}
                                        className={`p-3 rounded-2xl border transition-colors ${
                                            isCredit
                                                ? 'bg-amber-50/40 dark:bg-amber-950/15 border-amber-200/90 dark:border-amber-800/60'
                                                : 'bg-white dark:bg-slate-900/95 border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700'
                                        }`}
                                    >
                                        {/* Top Row: Index, Customer Name, Link Selector & Remove */}
                                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-start">
                                            <div className="sm:col-span-6">
                                                <div className="flex items-center justify-between mb-1">
                                                    <div className="flex items-center gap-1.5">
                                                        <span className="w-5 h-5 rounded-md bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[10px] font-black text-slate-600 dark:text-slate-300 inline-flex items-center justify-center">
                                                            {idx + 1}
                                                        </span>
                                                        <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider">
                                                            Customer Name
                                                        </label>
                                                    </div>

                                                    {item.customer_id ? (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-lime-300 border border-emerald-200/70 dark:border-emerald-800/60">
                                                            <UserCheck className="w-3 h-3" />
                                                            <span>Linked</span>
                                                        </span>
                                                    ) : isUnlinkedNewCustomer ? (
                                                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 border border-sky-200/70 dark:border-sky-800/60">
                                                            <UserPlus className="w-3 h-3" />
                                                            <span>Auto-Create</span>
                                                        </span>
                                                    ) : null}
                                                </div>

                                                <input
                                                    type="text"
                                                    value={item.customer_name}
                                                    onChange={(e) =>
                                                        onUpdateItem(idx, 'customer_name', e.target.value)
                                                    }
                                                    placeholder="Walk-in or customer name"
                                                    className="w-full h-9 px-3 rounded-xl text-xs font-bold text-slate-900 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-[#8DB600] dark:focus:border-lime-400 outline-none placeholder:font-normal placeholder:text-slate-400 dark:placeholder:text-slate-500"
                                                />
                                            </div>

                                            <div className="sm:col-span-6 flex items-end gap-2">
                                                <div className="flex-1 min-w-0">
                                                    <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider block mb-1">
                                                        Account Link
                                                    </label>
                                                    <select
                                                        value={item.customer_id || ''}
                                                        onChange={(e) =>
                                                            onUpdateItem(idx, 'customer_id', e.target.value)
                                                        }
                                                        className="w-full h-9 px-2.5 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-[#8DB600] dark:focus:border-lime-400 outline-none truncate cursor-pointer"
                                                    >
                                                        <option
                                                            value=""
                                                            className="bg-white dark:bg-slate-900 font-bold text-slate-800 dark:text-white"
                                                        >
                                                            {isUnlinkedNewCustomer
                                                                ? '+ Create as New Customer'
                                                                : 'Unlinked / Walk-in'}
                                                        </option>
                                                        <optgroup label="Link to Existing Account">
                                                            {customers.map((c) => (
                                                                <option
                                                                    key={c.id}
                                                                    value={c.id}
                                                                    className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                                                >
                                                                    {c.name}{' '}
                                                                    {Number(c.credit_balance) > 0
                                                                        ? `(Utang: ₱${c.credit_balance})`
                                                                        : ''}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    </select>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={() => onRemoveItem(idx)}
                                                    className="h-9 w-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 hover:border-rose-200 dark:hover:border-rose-800/60 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center justify-center shrink-0 transition-colors cursor-pointer"
                                                    title="Remove row"
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Bottom Row: Product, Qty Stepper, Payment Toggle & Line Total */}
                                        <div className="grid grid-cols-12 gap-2 items-end mt-2.5 pt-2.5 border-t border-slate-100 dark:border-slate-800/80">
                                            <div className="col-span-12 sm:col-span-5">
                                                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider block mb-1">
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
                                                            onUpdateItem(
                                                                idx,
                                                                'unit_price',
                                                                Number(prod.price) || 0
                                                            );
                                                        }
                                                    }}
                                                    className="w-full h-9 px-2.5 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 focus:border-[#8DB600] dark:focus:border-lime-400 outline-none truncate cursor-pointer"
                                                >
                                                    {products.map((p) => (
                                                        <option
                                                            key={p.id}
                                                            value={p.id}
                                                            className="bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100"
                                                        >
                                                            {p.name} (₱{Number(p.price || 0).toFixed(0)})
                                                        </option>
                                                    ))}
                                                </select>
                                            </div>

                                            <div className="col-span-5 sm:col-span-3">
                                                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider block mb-1">
                                                    Qty
                                                </label>
                                                <div className="flex items-center h-9 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/90 overflow-hidden">
                                                    <button
                                                        type="button"
                                                        onClick={() => stepQuantity(idx, item.quantity, -1)}
                                                        className="w-8 h-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                                                        aria-label="Decrease quantity"
                                                    >
                                                        <Minus className="w-3 h-3" />
                                                    </button>
                                                    <input
                                                        type="number"
                                                        min="1"
                                                        value={item.quantity}
                                                        onChange={(e) =>
                                                            onUpdateItem(idx, 'quantity', e.target.value)
                                                        }
                                                        className="w-full min-w-0 text-xs font-black text-slate-900 dark:text-white text-center bg-transparent outline-none font-mono"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => stepQuantity(idx, item.quantity, 1)}
                                                        className="w-8 h-full flex items-center justify-center text-slate-500 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors cursor-pointer shrink-0"
                                                        aria-label="Increase quantity"
                                                    >
                                                        <Plus className="w-3 h-3" />
                                                    </button>
                                                </div>
                                            </div>

                                            <div className="col-span-4 sm:col-span-2">
                                                <label className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 tracking-wider block mb-1">
                                                    Payment
                                                </label>
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        onUpdateItem(
                                                            idx,
                                                            'payment_method',
                                                            isCredit ? 'Cash' : 'Credit'
                                                        )
                                                    }
                                                    className={`w-full h-9 text-[11px] font-extrabold px-2 rounded-xl border transition-all cursor-pointer ${
                                                        isCredit
                                                            ? 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300 border-amber-300 dark:border-amber-700/80 hover:bg-amber-200/80 dark:hover:bg-amber-900/60'
                                                            : 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-lime-300 border-emerald-200 dark:border-emerald-800/70 hover:bg-emerald-100/80 dark:hover:bg-emerald-900/50'
                                                    }`}
                                                >
                                                    {isCredit ? 'Utang' : 'Cash'}
                                                </button>
                                            </div>

                                            <div className="col-span-3 sm:col-span-2 text-right">
                                                <label className="text-[10px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider block mb-1">
                                                    Total
                                                </label>
                                                <div
                                                    className={`h-9 flex items-center justify-end text-sm font-black font-mono ${
                                                        isCredit
                                                            ? 'text-amber-700 dark:text-amber-300'
                                                            : 'text-emerald-700 dark:text-lime-400'
                                                    }`}
                                                >
                                                    ₱{Number(item.total_amount || 0).toFixed(0)}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="flex justify-end pt-0.5">
                            <button
                                type="button"
                                onClick={onAddNewItem}
                                className="text-xs font-bold px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
                            >
                                <Plus className="w-3.5 h-3.5 text-emerald-600 dark:text-lime-400" />
                                <span>Add Customer Row</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Sticky Modal Footer */}
            <div
                id="tour-scan-save-bar"
                className="px-4 sm:px-5 py-3.5 bg-slate-50/95 dark:bg-slate-900/95 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3 shrink-0 transition-colors"
            >
                <button
                    type="button"
                    onClick={onClose}
                    disabled={isSaving}
                    className="h-10 px-4 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 disabled:opacity-50 transition-colors cursor-pointer"
                >
                    Cancel
                </button>

                <button
                    type="button"
                    onClick={onConfirmAndRecord}
                    disabled={isSaving || isAnalyzing || !hasItems}
                    style={!isSaving && !isAnalyzing && hasItems ? tenantPrimaryBtnStyle : undefined}
                    className="flex-1 max-w-xs h-10 px-4 disabled:bg-slate-200 dark:disabled:bg-slate-800/90 disabled:text-slate-400 dark:disabled:text-slate-500 disabled:border disabled:border-slate-300/60 dark:disabled:border-slate-700/70 disabled:shadow-none disabled:cursor-not-allowed text-white rounded-xl text-xs font-extrabold shadow-md hover:brightness-105 flex items-center justify-center gap-2 transition-all active:scale-95 cursor-pointer"
                >
                    {isSaving ? (
                        <>
                            <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                            <span>Saving Sales &amp; Image...</span>
                        </>
                    ) : hasItems ? (
                        <>
                            <Check className="w-4 h-4 stroke-[2.5] shrink-0" />
                            <span>
                                Save {parsedItems.length} {parsedItems.length === 1 ? 'Sale' : 'Sales'} (
                                {currency(grandTotal, { symbol: '₱' }).format()})
                            </span>
                        </>
                    ) : (
                        <span>Scan or add rows to save</span>
                    )}
                </button>
            </div>
        </div>
    );
}