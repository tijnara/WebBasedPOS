// src/components/CustomerCard.jsx
import React from 'react';
import { Card, CardContent, Button } from './ui';
import InlineWaterLoader from './ui/InlineWaterLoader';

const EditIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path d="M15.232 4.232a1 1 0 011.414 0l3.122 3.122a1 1 0 010 1.414l-9.193 9.193a1 1 0 01-.393.242l-4.95 1.65a.5.5 0 01-.63-.63l1.65-4.95a1 1 0 01.242-.393l9.193-9.193zM16.646 5.646l-9.193 9.193-.97 2.91 2.91-.97 9.193-9.193-2.94-2.94z" />
    </svg>
);

const DeleteIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
        <path fillRule="evenodd" d="M9 3a3 3 0 00-3 3v1H4a1 1 0 100 2h1v10a3 3 0 003 3h8a3 3 0 003-3V9h1a1 1 0 100-2h-2V6a3 3 0 00-3-3H9zm8 4V6a1 1 0 00-1-1H9a1 1 0 00-1 1v1h8zM8 9a1 1 0 011 1v7a1 1 0 11-2 0v-7a1 1 0 011-1zm5 1a1 1 0 10-2 0v7a1 1 0 102 0v-7zm4 0a1 1 0 00-1-1 1 1 0 00-1 1v7a1 1 0 102 0v-7z" clipRule="evenodd" />
    </svg>
);

export const CustomerCard = ({
                                 customer,
                                 onEdit,
                                 onDelete,
                                 onItemClick,
                                 isLoading = false,
                                 isDemo = false,
                             }) => {
    if (isLoading && !isDemo) {
        return (
            <Card className="mb-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs">
                <CardContent className="p-4 flex items-center justify-center min-h-[110px]">
                    <InlineWaterLoader text="" variant="neon-ring" className="py-2 min-h-0" />
                </CardContent>
            </Card>
        );
    }

    if (!customer) return null;

    return (
        <Card
            onClick={() => onItemClick?.(customer)}
            className={`mb-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-2xs transition-colors ${
                onItemClick ? 'cursor-pointer hover:bg-slate-50/70 dark:hover:bg-slate-800/40' : ''
            }`}
        >
            <CardContent className="p-4">
                <div className="flex justify-between items-start gap-2">
                    <div className="min-w-0">
                        <h3 className="font-semibold text-base sm:text-lg text-slate-900 dark:text-slate-100 truncate">
                            {customer.name}
                        </h3>
                        {customer.email && (
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
                                {customer.email}
                            </p>
                        )}
                        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                            {customer.phone || 'No phone'}
                        </p>
                    </div>

                    {(onEdit || onDelete) && (
                        <div
                            className="flex flex-col space-y-1 shrink-0"
                            onClick={(e) => e.stopPropagation()}
                        >
                            {onEdit && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-blue-600 dark:text-blue-400 cursor-pointer"
                                    onClick={() => onEdit(customer)}
                                    title="Edit Customer"
                                >
                                    <EditIcon />
                                </Button>
                            )}
                            {onDelete && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="h-8 w-8 text-red-600 dark:text-red-400 cursor-pointer"
                                    onClick={() => onDelete(customer)}
                                    title="Delete Customer"
                                >
                                    <DeleteIcon />
                                </Button>
                            )}
                        </div>
                    )}
                </div>

                <div className="text-xs text-slate-500 dark:text-slate-400 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    Added: {customer.dateAdded ? new Date(customer.dateAdded).toLocaleDateString() : 'N/A'}
                </div>
            </CardContent>
        </Card>
    );
};

export default CustomerCard;