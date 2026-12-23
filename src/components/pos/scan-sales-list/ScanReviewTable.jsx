// src/components/pos/scan-sales-list/ScanReviewTable.jsx
import React from 'react';
import { Trash2, UserCheck, UserPlus, Plus } from 'lucide-react';
import currency from 'currency.js';

export default function ScanReviewTable({
    parsedItems,
    updateItem,
    removeItem,
    onAddNewItem,
    totalCreditAmount,
    grandTotal,
    customers,
    products,
    isDemo,
    tenantSoftPillStyle,
}) {
    if (!parsedItems || parsedItems.length === 0) return null;

    return (
        <div id="tour-scan-parsed-table" className="space-y-3 animate-in fade-in duration-200">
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
                            className="dark:text-lime-400 font-bold text-sm"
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
                                            className="text-[9px] dark:text-lime-400 font-bold flex items-center gap-0.5"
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
                                    onChange={(e) => updateItem(idx, 'customer_name', e.target.value)}
                                    placeholder="Name on paper"
                                    className="w-full text-xs font-bold text-slate-800 dark:text-slate-100 bg-transparent border-b border-slate-200 dark:border-slate-700 outline-none pb-0.5 placeholder:font-normal"
                                />
                                <select
                                    value={item.customer_id || ''}
                                    onChange={(e) => updateItem(idx, 'customer_id', e.target.value)}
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
                                            updateItem(idx, 'product_id', prod.id);
                                            updateItem(idx, 'product_name', prod.name);
                                            updateItem(idx, 'unit_price', Number(prod.price) || 0);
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
                                    onChange={(e) => updateItem(idx, 'quantity', e.target.value)}
                                    className="w-full text-xs font-black text-slate-800 dark:text-slate-100 text-center bg-slate-50 dark:bg-slate-800 rounded py-1 border border-slate-200 dark:border-slate-700 outline-none"
                                />
                            </div>

                            <div className="w-20 text-center">
                                <label className="text-[9px] uppercase font-bold text-slate-400 dark:text-slate-500 tracking-wider block mb-0.5">
                                    Payment
                                </label>
                                <button
                                    type="button"
                                    onClick={() => updateItem(idx, 'payment_method', isCredit ? 'Cash' : 'Credit')}
                                    style={!isCredit ? tenantSoftPillStyle : undefined}
                                    className={`w-full text-[10px] font-bold py-1 px-1.5 rounded-lg border transition-all cursor-pointer ${
                                        isCredit
                                            ? 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-400 border-amber-300 dark:border-amber-800/60 hover:bg-amber-200 dark:hover:bg-amber-950'
                                            : 'dark:text-lime-300 hover:brightness-95'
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
                                    className={`text-xs font-black font-mono ${isCredit ? 'text-amber-700 dark:text-amber-400' : 'dark:text-lime-400'}`}
                                >
                                    ₱{Number(item.total_amount || 0).toFixed(0)}
                                </span>
                            </div>

                            <button
                                type="button"
                                onClick={() => removeItem(idx)}
                                className="p-1.5 text-slate-400 hover:text-rose-500 dark:hover:text-rose-400 transition-colors ml-1 cursor-pointer"
                                title="Remove entry"
                            >
                                <Trash2 className="w-3.5 h-3.5" />
                            </button>
                        </div>
                    );
                })}
            </div>

            {!isDemo && (
                <div className="flex justify-end pt-1">
                    <button
                        id="tour-scan-add-row"
                        type="button"
                        onClick={onAddNewItem}
                        style={tenantSoftPillStyle}
                        className="text-xs font-bold dark:text-lime-300 hover:brightness-95 border px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition-all active:scale-95 shadow-2xs cursor-pointer"
                    >
                        <Plus className="w-3.5 h-3.5" /> Add Customer Row
                    </button>
                </div>
            )}
        </div>
    );
}
