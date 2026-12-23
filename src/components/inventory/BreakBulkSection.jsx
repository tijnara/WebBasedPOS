// src/components/inventory/BreakBulkSection.jsx
import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { logActivity } from '../../hooks/useActivityLogs';
import { Button, Card, CardContent } from '../ui';
import { Boxes, ArrowRight } from 'lucide-react';
import { toNumericStaffId } from './inventoryHelpers';

export default function BreakBulkSection({ products, onSuccess, isDemo, targetStoreId }) {
    const childProducts = products.filter(
        (p) => p.parent_product_id && p.conversion_rate > 1
    );
    const user = useStore((s) => s.user);
    const addToast = useStore((s) => s.addToast);
    const queryClient = useQueryClient();

    const handleBreak = async (child) => {
        if (isDemo || !targetStoreId) {
            addToast?.({
                title: 'Demo Mode — Read-Only',
                description: 'Unboxing bulk cases is disabled in Demo Mode.',
                variant: 'warning',
            });
            return;
        }

        const parent = products.find((p) => String(p.id) === String(child.parent_product_id));
        if (!parent || parent.stock < 1) {
            addToast?.({
                title: 'No Stock Available',
                description: `No ${parent?.name || 'parent pack'} left to unbox.`,
                variant: 'destructive',
            });
            return;
        }

        try {
            const { error } = await supabase.rpc('break_bulk_stock', {
                p_parent_id: parent.id,
                p_child_id: child.id,
                p_quantity_cases: 1,
                p_staff_id: toNumericStaffId(user?.id),
            });
            if (error) throw error;

            await logActivity({
                user: { ...user, store_id: targetStoreId },
                action: 'UPDATE',
                entity_type: 'INVENTORY',
                description: `Unboxed 1 case of ${parent.name} into +${child.conversion_rate} units of ${child.name}`,
            });

            addToast?.({
                title: 'Case Unboxed Successfully',
                description: `Converted 1 ${parent.name} into ${child.conversion_rate} ${child.name}s.`,
                variant: 'success',
            });
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            await queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            onSuccess?.();
        } catch (error) {
            addToast?.({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    if (childProducts.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 sm:py-16 px-4 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors">
                <div
                    style={{
                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.14)',
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.3)',
                        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                    }}
                    className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl border flex items-center justify-center mb-3"
                >
                    <Boxes className="h-5 w-5 sm:h-6 sm:w-6" style={{ color: 'var(--store-accent, #6abf45)' }} />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">No Convertible Bulk Products</h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-sm text-center">
                    Link individual items to parent wholesale packs in Product Management to enable instant bulk unboxing.
                </p>
            </div>
        );
    }

    return (
        <div className="space-y-2.5 sm:space-y-4 animate-in fade-in duration-200">
            <div className="glass-panel p-3 sm:p-4 rounded-xl sm:rounded-2xl flex items-start gap-3 transition-colors">
                <div
                    style={{
                        backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                        borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                        color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                    }}
                    className="p-2 sm:p-2.5 rounded-xl border shrink-0"
                >
                    <Boxes className="w-4 h-4 sm:w-5 sm:h-5" style={{ color: 'var(--store-accent, #6abf45)' }} />
                </div>
                <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">Case Conversion &amp; Bulk Breaking</h3>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px] sm:text-xs mt-0.5">
                        Open master packaging (Parent) to restock individual saleable units (Child). Stock will deduct automatically.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                {childProducts.map((child) => {
                    const parent = products.find((p) => String(p.id) === String(child.parent_product_id));
                    const canBreak = Boolean(parent && parent.stock >= 1 && !isDemo);

                    return (
                        <Card key={child.id} className={`rounded-xl sm:rounded-2xl transition-all duration-200 hover:shadow-md ${!canBreak ? 'opacity-70' : ''}`}>
                            <CardContent className="p-3.5 sm:p-5 flex flex-col justify-between h-full">
                                <div>
                                    <div className="flex justify-between items-start gap-2 mb-2">
                                        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug">{child.name}</h4>
                                        <span
                                            style={{
                                                backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                                                borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.32)',
                                                color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                                            }}
                                            className="text-[10px] font-black px-2 py-0.5 rounded-full whitespace-nowrap border"
                                        >
                                            x{child.conversion_rate} Units
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                                        <span>Current Stock:</span>
                                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100 bg-white/60 dark:bg-slate-800/70 border border-slate-200/70 dark:border-white/10 px-1.5 py-0.5 rounded text-xs">{child.stock}</span>
                                    </div>

                                    <div className="bg-slate-50 dark:bg-slate-800/60 rounded-xl p-2.5 sm:p-3 border border-slate-200/70 dark:border-white/10 mb-3 sm:mb-4">
                                        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                                            Source Wholesale Pack
                                        </span>
                                        <div className="flex justify-between items-center gap-2">
                                            <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate">{parent?.name || 'Unknown'}</span>
                                            <span
                                                style={
                                                    parent?.stock > 0
                                                        ? {
                                                            backgroundColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.15)',
                                                            borderColor: 'rgba(var(--store-accent-rgb, 106, 191, 69), 0.28)',
                                                            color: 'var(--store-accent-text, var(--store-accent, #6abf45))',
                                                        }
                                                        : undefined
                                                }
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${parent?.stock > 0 ? 'border' : 'bg-rose-500/15 text-rose-800 dark:text-rose-300 border border-rose-500/25'}`}
                                            >
                                                {parent?.stock || 0} cases left
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <Button
                                    type="button"
                                    variant={canBreak ? 'primary' : 'outline'}
                                    onClick={() => handleBreak(child)}
                                    disabled={!canBreak}
                                    className="w-full h-9 text-xs font-bold rounded-xl cursor-pointer"
                                >
                                    {canBreak ? (
                                        <span className="flex items-center justify-center gap-1.5">
                                            Open 1 Case <ArrowRight className="w-3.5 h-3.5" /> <span className="font-black">+{child.conversion_rate} Units</span>
                                        </span>
                                    ) : (
                                        'No Cases Available'
                                    )}
                                </Button>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
}