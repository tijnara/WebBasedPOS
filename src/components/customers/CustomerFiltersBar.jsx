// src/components/customers/CustomerFiltersBar.jsx
import React from 'react';
import { Input } from '../ui';
import { Search, X, ChevronUp, ChevronDown } from 'lucide-react';

export default function CustomerFiltersBar({
                                               searchInputRef,
                                               searchTerm,
                                               setSearchTerm,
                                               balanceFilter,
                                               setBalanceFilter,
                                               totalCustomers,
                                               customersWithDebt,
                                               sortConfig,
                                               requestSort,
                                               preventEnterReload
                                           }) {
    return (
        <>
            <div
                id="tour-customer-filters"
                className="flex flex-col sm:flex-row items-center justify-between gap-2 sm:gap-3 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xs"
            >
                <div className="relative flex items-center w-full sm:max-w-md">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none z-10" />
                    <Input
                        ref={searchInputRef}
                        type="text"
                        placeholder="Search customer by name, contact, or address... (/)"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                        onKeyDown={preventEnterReload}
                        style={{
                            paddingLeft: '2.5rem',
                            paddingRight: searchTerm ? '2.25rem' : '0.875rem'
                        }}
                        className="w-full h-9 sm:h-10 !pl-10 text-xs sm:text-sm rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500"
                    />
                    {searchTerm && (
                        <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            aria-label="Clear search"
                            className="absolute right-2.5 top-1/2 -translate-y-1/2 z-10 p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    )}
                </div>

                <div className="flex items-center gap-1.5 w-full sm:w-auto overflow-x-auto no-scrollbar pb-0.5 sm:pb-0">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mr-1 hidden sm:inline">
                        Filter:
                    </span>
                    <button
                        type="button"
                        onClick={() => setBalanceFilter('all')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'all'
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        All ({totalCustomers})
                    </button>
                    <button
                        type="button"
                        onClick={() => setBalanceFilter('debt')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'debt'
                                ? 'bg-rose-600 text-white shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        <span>With Utang</span>
                        {customersWithDebt > 0 && (
                            <span className="w-2 h-2 rounded-full bg-rose-400" />
                        )}
                    </button>
                    <button
                        type="button"
                        onClick={() => setBalanceFilter('zero')}
                        className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                            balanceFilter === 'zero'
                                ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-2xs'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                        }`}
                    >
                        Zero Balance
                    </button>
                </div>
            </div>

            <div className="flex md:hidden items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs shadow-2xs">
                <span className="text-slate-500 dark:text-slate-400 font-bold uppercase tracking-wider text-[10px]">
                    Sort by:
                </span>
                <div className="flex items-center gap-1.5">
                    <select
                        value={sortConfig.key}
                        onChange={(e) => requestSort(e.target.value)}
                        className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2.5 py-1 text-xs font-bold text-slate-800 dark:text-slate-100 outline-none focus:border-[#8DB600] dark:[color-scheme:dark] cursor-pointer"
                    >
                        <option value="name" className="bg-white dark:bg-slate-900">Customer Name</option>
                        <option value="phone" className="bg-white dark:bg-slate-900">Contact Number</option>
                        <option value="address" className="bg-white dark:bg-slate-900">Delivery Address</option>
                        <option value="dateAdded" className="bg-white dark:bg-slate-900">Date Registered</option>
                        <option value="lastOrderDate" className="bg-white dark:bg-slate-900">Last Order Date</option>
                        <option value="credit_balance" className="bg-white dark:bg-slate-900">Utang Balance</option>
                        <option value="utangDate" className="bg-white dark:bg-slate-900">Utang Date</option>
                    </select>
                    <button
                        type="button"
                        onClick={() => requestSort(sortConfig.key)}
                        className="p-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[#8DB600] font-bold cursor-pointer"
                        title="Toggle Asc/Desc"
                    >
                        {sortConfig.direction === 'asc' ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                        )}
                    </button>
                </div>
            </div>
        </>
    );
}