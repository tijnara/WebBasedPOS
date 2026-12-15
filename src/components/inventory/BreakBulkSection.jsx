// src/components/inventory/BreakBulkSection.jsx
import React from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { logActivity } from '../../hooks/useActivityLogs';
import { Button, Card, CardContent } from '../ui';
import { Boxes, ArrowRight } from 'lucide-react';

export default function BreakBulkSection({ products, onSuccess, isDemo, onBlockDemo }) {
    const childProducts = products.filter((p) => p.parent_product_id && p.conversion_rate > 1);
    const { user, addToast } = useStore();
    const queryClient = useQueryClient();

    const handleBreak = async (child) => {
        if (isDemo) {
            onBlockDemo?.('Unboxing bulk cases');
            return;
        }

        const parent = products.find((p) => p.id === child.parent_product_id);
        if (!parent || parent.stock < 1) {
            addToast({
                title: 'No Stock Available',
                description: `No ${parent?.name || 'parent pack'} left to unbox.`,
                variant: 'destructive'
            });
            return;
        }
        try {
            const { error } = await supabase.rpc('break_bulk_stock', {
                p_parent_id: parent.id,
                p_child_id: child.id,
                p_quantity_cases: 1,
                p_staff_id: user?.id
            });
            if (error) throw error;

            await logActivity({
                user,
                action: 'UPDATE',
                entity_type: 'INVENTORY',
                description: `Unboxed 1 case of ${parent.name} into +${child.conversion_rate} units of ${child.name}`
            });

            addToast({
                title: 'Case Unboxed Successfully',
                description: `Converted 1 ${parent.name} into ${child.conversion_rate} ${child.name}s.`,
                variant: 'success'
            });
            await queryClient.invalidateQueries({ queryKey: ['products'] });
            await queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            onSuccess?.();
        } catch (error) {
            addToast({ title: 'Error', description: error.message, variant: 'destructive' });
        }
    };

    if (childProducts.length === 0) {
        return (
            <div className="flex flex-col items-center justify-center py-12 sm:py-16 px-4 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-dashed border-slate-300 dark:border-slate-800 transition-colors">
                <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-lime-50 dark:bg-lime-950/50 text-[#8DB600] dark:text-lime-400 flex items-center justify-center mb-3">
                    <Boxes className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <h3 className="text-sm sm:text-base font-bold text-slate-800 dark:text-slate-100">
                    No Convertible Bulk Products
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-xs mt-1 max-w-sm text-center">
                    Link individual items to parent wholesale packs in Product Management to enable instant bulk unboxing.
                </p>
            </div>
        );
    }

    return (
        <div id="tour-inv-break-bulk" className="space-y-2.5 sm:space-y-4 animate-in fade-in duration-200">
            <div className="bg-gradient-to-r from-lime-50 via-white to-lime-50/30 dark:from-lime-950/40 dark:via-slate-900 dark:to-lime-950/20 p-3 sm:p-4 rounded-xl sm:rounded-2xl border border-lime-200 dark:border-lime-900/60 flex items-start gap-3 shadow-2xs transition-colors">
                <div className="bg-white dark:bg-slate-800 p-2 sm:p-2.5 rounded-xl shadow-xs text-[#8DB600] dark:text-lime-400 border border-lime-100 dark:border-slate-700 shrink-0">
                    <Boxes className="w-4 h-4 sm:w-5 sm:h-5" />
                </div>
                <div>
                    <h3 className="font-extrabold text-slate-900 dark:text-slate-100 text-xs sm:text-sm">
                        Case Conversion &amp; Bulk Breaking
                    </h3>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px] sm:text-xs mt-0.5">
                        Open master packaging (Parent) to restock individual saleable units (Child). Stock will deduct automatically.
                    </p>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 sm:gap-4">
                {childProducts.map((child) => {
                    const parent = products.find((p) => p.id === child.parent_product_id);
                    const canBreak = parent && parent.stock >= 1;

                    return (
                        <Card
                            key={child.id}
                            className={`rounded-xl sm:rounded-2xl transition-all duration-200 border border-slate-200/90 dark:border-slate-800 shadow-2xs hover:shadow-md ${
                                !canBreak
                                    ? 'opacity-70 bg-slate-50/50 dark:bg-slate-800/40'
                                    : 'bg-white dark:bg-slate-900'
                            }`}
                        >
                            <CardContent className="p-3.5 sm:p-5 flex flex-col justify-between h-full">
                                <div>
                                    <div className="flex justify-between items-start gap-2 mb-2">
                                        <h4 className="font-bold text-sm text-slate-900 dark:text-slate-100 leading-snug">
                                            {child.name}
                                        </h4>
                                        <span className="text-[10px] font-black bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 px-2 py-0.5 rounded-full whitespace-nowrap border border-lime-200 dark:border-lime-900/60">
                                            x{child.conversion_rate} Units
                                        </span>
                                    </div>
                                    <div className="text-xs text-slate-500 dark:text-slate-400 mb-3 flex items-center gap-1.5">
                                        <span>Current Stock:</span>
                                        <span className="font-mono font-bold text-slate-900 dark:text-slate-100 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-xs">
                                            {child.stock}
                                        </span>
                                    </div>

                                    <div className="bg-slate-50 dark:bg-slate-800/80 rounded-xl p-2.5 sm:p-3 border border-slate-200/70 dark:border-slate-700/80 mb-3 sm:mb-4">
                                        <span className="text-[9px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">
                                            Source Wholesale Pack
                                        </span>
                                        <div className="flex justify-between items-center gap-2">
                                            <span className="font-semibold text-slate-800 dark:text-slate-200 text-xs truncate">
                                                {parent?.name || 'Unknown'}
                                            </span>
                                            <span
                                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full shrink-0 ${
                                                    parent?.stock > 0
                                                        ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                                                        : 'bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300'
                                                }`}
                                            >
                                                {parent?.stock || 0} cases left
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <Button
                                    type="button"
                                    onClick={() => handleBreak(child)}
                                    disabled={!canBreak || isDemo}
                                    className={`w-full h-9 text-xs font-bold rounded-xl shadow-xs transition-all cursor-pointer ${
                                        canBreak && !isDemo
                                            ? 'bg-[#8DB600] hover:bg-[#7ca000] text-white active:scale-95'
                                            : 'bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600 cursor-not-allowed'
                                    }`}
                                >
                                    {canBreak ? (
                                        <span className="flex items-center justify-center gap-1.5">
                                            Open 1 Case <ArrowRight className="w-3.5 h-3.5" />{' '}
                                            <span className="font-black">+{child.conversion_rate} Units</span>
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