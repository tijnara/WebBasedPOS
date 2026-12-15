// src/components/customers/CustomerCard.jsx
import React from 'react';
import { format } from 'date-fns';
import InlineWaterLoader from '../ui/InlineWaterLoader';

const CustomerCard = ({ customer, isLoading = false, isDemo = false, onItemClick }) => {
    if (isLoading && !isDemo) {
        return (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 shadow-2xs flex items-center justify-center min-h-[130px]">
                <InlineWaterLoader text="" variant="neon-ring" className="py-2 min-h-0" />
            </div>
        );
    }

    if (!customer) return null;

    return (
        <div
            onClick={() => onItemClick?.(customer)}
            className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors ${
                onItemClick ? 'cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40' : ''
            }`}
        >
            <div className="p-4 space-y-3">
                <div className="flex justify-between items-start gap-2">
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                            {customer.name}
                        </div>
                        <div className="text-xs text-slate-500 dark:text-slate-400">
                            {customer.phone || 'No phone'}
                        </div>
                    </div>
                    <div className="text-right shrink-0 ml-2">
                        <div className="text-xs text-slate-500 dark:text-slate-400 font-mono">
                            {customer.dateAdded ? format(new Date(customer.dateAdded), 'MMM d, yyyy') : 'N/A'}
                        </div>
                    </div>
                </div>

                <div className="space-y-1 pt-1">
                    {customer.email && (
                        <div className="text-xs truncate">
                            <span className="text-slate-500 dark:text-slate-400">Email: </span>
                            <span className="text-slate-800 dark:text-slate-200">{customer.email}</span>
                        </div>
                    )}
                    {customer.address && (
                        <div className="text-xs">
                            <span className="text-slate-500 dark:text-slate-400">Address: </span>
                            <span className="text-slate-800 dark:text-slate-200">{customer.address}</span>
                        </div>
                    )}
                </div>

                <div className="flex justify-between items-center text-xs text-slate-500 dark:text-slate-400 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <span>
                        Added by:{' '}
                        <span className="font-semibold text-slate-700 dark:text-slate-300">
                            {customer.users?.name || 'N/A'}
                        </span>
                    </span>
                </div>
            </div>
        </div>
    );
};

export default CustomerCard;