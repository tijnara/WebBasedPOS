// src/components/dashboard/ProductSalesDonutCard.jsx
import React, { useMemo, useState, useEffect } from 'react';
import dynamic from 'next/dynamic';
import './chartSetup';
import { useQuery } from '@tanstack/react-query';
import currency from 'currency.js';
import { supabase } from '../../lib/supabaseClient';
import { useStore } from '../../store/useStore';
import { Card, CardHeader, CardContent } from '../ui';
import { Package, RotateCcw } from 'lucide-react';

const Doughnut = dynamic(() => import('react-chartjs-2').then((mod) => mod.Doughnut), {
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Product Breakdown...</div>
});

const FALLBACK_HEX = '#6abf45';
const FALLBACK_RGB = '106, 191, 69';

function hexToRgb(hex) {
    const clean = /^#[0-9A-Fa-f]{6}$/.test(String(hex || '').trim())
        ? String(hex).trim()
        : FALLBACK_HEX;
    return {
        r: parseInt(clean.slice(1, 3), 16),
        g: parseInt(clean.slice(3, 5), 16),
        b: parseInt(clean.slice(5, 7), 16),
    };
}

function rgbToHex({ r, g, b }) {
    const clamp = (n) => Math.max(0, Math.min(255, Math.round(n)));
    return (
        '#' +
        [clamp(r), clamp(g), clamp(b)]
            .map((x) => x.toString(16).padStart(2, '0'))
            .join('')
            .toUpperCase()
    );
}

function rgbToHsl({ r, g, b }) {
    const rn = r / 255;
    const gn = g / 255;
    const bn = b / 255;
    const max = Math.max(rn, gn, bn);
    const min = Math.min(rn, gn, bn);
    const delta = max - min;
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (delta !== 0) {
        s = delta / (1 - Math.abs(2 * l - 1));
        if (max === rn) h = ((gn - bn) / delta) % 6;
        else if (max === gn) h = (bn - rn) / delta + 2;
        else h = (rn - gn) / delta + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
    }
    return { h, s, l };
}

function hslToRgb({ h, s, l }) {
    const hue = ((h % 360) + 360) % 360;
    const sat = Math.max(0, Math.min(1, s));
    const light = Math.max(0, Math.min(1, l));
    const c = (1 - Math.abs(2 * light - 1)) * sat;
    const x = c * (1 - Math.abs(((hue / 60) % 2) - 1));
    const m = light - c / 2;
    let r1 = 0, g1 = 0, b1 = 0;

    if (hue < 60) { r1 = c; g1 = x; }
    else if (hue < 120) { r1 = x; g1 = c; }
    else if (hue < 180) { g1 = c; b1 = x; }
    else if (hue < 240) { g1 = x; b1 = c; }
    else if (hue < 300) { r1 = x; b1 = c; }
    else { r1 = c; b1 = x; }

    return { r: (r1 + m) * 255, g: (g1 + m) * 255, b: (b1 + m) * 255 };
}

function buildDonutPalette(accentHex, count, isDark) {
    const baseHsl = rgbToHsl(hexToRgb(accentHex));
    const baseHue = baseHsl.h || 95;
    const sat = Math.max(0.45, Math.min(0.76, baseHsl.s || 0.62));
    const baseLight = isDark ? 0.54 : 0.44;
    const hueStep = 34;

    return Array.from({ length: Math.max(1, count) }, (_, idx) => {
        const hue = (baseHue + idx * hueStep) % 360;
        const lightOffset = idx % 2 === 0 ? 0 : isDark ? 0.08 : -0.05;
        const l = Math.max(0.28, Math.min(0.68, baseLight + lightOffset));
        return rgbToHex(hslToRgb({ h: hue, s: sat, l }));
    });
}

function readTenantDonutTheme() {
    if (typeof window === 'undefined' || typeof document === 'undefined') {
        return {
            accentHex: FALLBACK_HEX,
            textHex: FALLBACK_HEX,
            rgbTuple: FALLBACK_RGB,
            isDark: false,
        };
    }
    const styles = getComputedStyle(document.documentElement);
    const accentHex = (styles.getPropertyValue('--store-accent') || '').trim() || FALLBACK_HEX;
    const textHex = (styles.getPropertyValue('--store-accent-text') || '').trim() || accentHex;
    const rgbTuple = (styles.getPropertyValue('--store-accent-rgb') || '').trim() || FALLBACK_RGB;
    const isDark = document.documentElement.classList.contains('dark');
    return { accentHex, textHex, rgbTuple, isDark };
}

const formatPeso = (val) =>
    currency(Number(val) || 0, { symbol: '₱', precision: 2 }).format();

export default function ProductSalesDonutCard() {
    const user = useStore((state) => state.user);
    const [selectedProductName, setSelectedProductName] = useState(null);
    const [tenantTheme, setTenantTheme] = useState(readTenantDonutTheme);

    useEffect(() => {
        setTenantTheme(readTenantDonutTheme());
        if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
        const observer = new MutationObserver(() => {
            setTenantTheme(readTenantDonutTheme());
        });
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'style'],
        });
        return () => observer.disconnect();
    }, [selectedProductName]);

    const { data: productSalesBreakdown, isLoading } = useQuery({
        queryKey: ['product-sales-breakdown-all-time', user?.isDemo],
        queryFn: async () => {
            if (user?.isDemo) {
                return [
                    { name: 'Refill 5 Gal', revenue: 185000.00 },
                    { name: 'Refill 10 Gal', revenue: 142000.50 },
                    { name: 'Dispenser Jug', revenue: 64500.00 },
                    { name: 'Mineral Bottle 1L', revenue: 38200.75 },
                    { name: 'Alkaline Refill', revenue: 29400.00 }
                ];
            }

            const { data, error } = await supabase
                .from('sale_items')
                .select('product_name, total_price, quantity, unit_price');

            if (error) throw error;

            const salesByProduct = {};
            (data || []).forEach((item) => {
                const rawName = (item.product_name || '').trim();
                if (!rawName || rawName.toLowerCase() === 'unknown') return;

                const lineTotal =
                    item.total_price !== undefined && item.total_price !== null
                        ? Number(item.total_price)
                        : Number(item.quantity || 0) * Number(item.unit_price || 0);

                salesByProduct[rawName] = (salesByProduct[rawName] || 0) + (Number.isNaN(lineTotal) ? 0 : lineTotal);
            });

            return Object.entries(salesByProduct)
                .map(([name, revenue]) => ({ name, revenue }))
                .filter((p) => p.revenue > 0)
                .sort((a, b) => b.revenue - a.revenue)
                .slice(0, 8);
        },
        staleTime: 1000 * 60 * 60
    });

    const totalProductRevenue = useMemo(() => {
        if (!productSalesBreakdown || !productSalesBreakdown.length) return 0;
        return productSalesBreakdown.reduce((acc, p) => acc + (Number(p.revenue) || 0), 0);
    }, [productSalesBreakdown]);

    const selectedProduct = useMemo(() => {
        if (!selectedProductName || !productSalesBreakdown) return null;
        const found = productSalesBreakdown.find((p) => p.name === selectedProductName);
        if (!found) return null;
        const sharePct =
            totalProductRevenue > 0 ? ((Number(found.revenue) / totalProductRevenue) * 100).toFixed(1) : '0.0';
        return { ...found, sharePct };
    }, [selectedProductName, productSalesBreakdown, totalProductRevenue]);

    const donutChartData = useMemo(() => {
        if (!productSalesBreakdown || productSalesBreakdown.length === 0) {
            return { labels: [], datasets: [] };
        }

        const palette = buildDonutPalette(
            tenantTheme.accentHex,
            productSalesBreakdown.length,
            tenantTheme.isDark
        );

        return {
            labels: productSalesBreakdown.map((p) => p.name),
            datasets: [
                {
                    data: productSalesBreakdown.map((p) => p.revenue),
                    backgroundColor: productSalesBreakdown.map((p, idx) => {
                        const baseSlice = palette[idx % palette.length];
                        if (!selectedProductName) return baseSlice;
                        return p.name === selectedProductName ? baseSlice : `${baseSlice}44`;
                    }),
                    borderColor: tenantTheme.isDark ? '#0f172a' : '#ffffff',
                    borderWidth: 2,
                    hoverOffset: 6
                }
            ]
        };
    }, [productSalesBreakdown, selectedProductName, tenantTheme]);

    const donutChartOptions = useMemo(
        () => ({
            responsive: true,
            maintainAspectRatio: false,
            cutout: '62%',
            onClick: (_event, elements) => {
                if (elements && elements.length > 0 && productSalesBreakdown?.[elements[0].index]) {
                    const clickedName = productSalesBreakdown[elements[0].index].name;
                    setSelectedProductName((prev) => (prev === clickedName ? null : clickedName));
                } else {
                    setSelectedProductName(null);
                }
            },
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        usePointStyle: true,
                        boxWidth: 8,
                        padding: 14,
                        color: tenantTheme.isDark ? '#cbd5e1' : '#475569',
                        font: { family: 'Inter', weight: '600', size: 11 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(15, 23, 42, 0.95)',
                    titleColor: '#ffffff',
                    bodyColor: '#cbd5e1',
                    padding: 10,
                    cornerRadius: 8,
                    callbacks: {
                        label: (context) => {
                            const val = Number(context.parsed || 0);
                            const pct =
                                totalProductRevenue > 0
                                    ? ((val / totalProductRevenue) * 100).toFixed(1)
                                    : '0.0';
                            return ` ${context.label}: ${formatPeso(val)} (${pct}%)`;
                        }
                    }
                }
            }
        }),
        [productSalesBreakdown, totalProductRevenue, tenantTheme.isDark]
    );

    const activeTone = tenantTheme.isDark ? tenantTheme.accentHex : tenantTheme.textHex;

    return (
        <Card className="shadow-2xs min-h-[390px] flex flex-col bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl">
            <CardHeader className="bg-transparent pb-0 shrink-0 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                    <div
                        style={{
                            backgroundColor: `rgba(${tenantTheme.rgbTuple}, 0.14)`,
                            borderColor: `rgba(${tenantTheme.rgbTuple}, 0.32)`,
                            color: activeTone,
                        }}
                        className="w-7 h-7 rounded-xl border flex items-center justify-center shrink-0"
                    >
                        <Package className="w-3.5 h-3.5" style={{ color: tenantTheme.accentHex }} />
                    </div>
                    <h3 className="font-bold text-slate-800 dark:text-white text-base truncate">
                        Sales by Product
                    </h3>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                    {selectedProduct && (
                        <button
                            type="button"
                            onClick={() => setSelectedProductName(null)}
                            className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 inline-flex items-center gap-1 cursor-pointer transition-colors"
                            title="Reset product selection"
                        >
                            <RotateCcw className="w-2.5 h-2.5" />
                            <span>Reset</span>
                        </button>
                    )}
                    <span
                        style={{
                            backgroundColor: `rgba(${tenantTheme.rgbTuple}, 0.14)`,
                            borderColor: `rgba(${tenantTheme.rgbTuple}, 0.34)`,
                            color: activeTone,
                        }}
                        className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full border"
                    >
                        {formatPeso(totalProductRevenue)}
                    </span>
                </div>
            </CardHeader>

            <CardContent className="p-4 pt-2 flex-1 flex flex-col w-full h-full gap-2.5">
                {selectedProduct && (
                    <div
                        style={{
                            backgroundColor: `rgba(${tenantTheme.rgbTuple}, 0.12)`,
                            borderColor: `rgba(${tenantTheme.rgbTuple}, 0.32)`,
                        }}
                        className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs"
                    >
                        <span className="font-bold text-slate-900 dark:text-white truncate">
                            {selectedProduct.name}
                        </span>
                        <div className="flex items-center gap-2 shrink-0">
                            <span
                                style={{ color: activeTone }}
                                className="px-1.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-white/80 dark:bg-slate-900/80 border border-black/5 dark:border-white/10"
                            >
                                {selectedProduct.sharePct}% share
                            </span>
                            <span
                                style={{ color: activeTone }}
                                className="font-mono font-black"
                            >
                                {formatPeso(selectedProduct.revenue)}
                            </span>
                        </div>
                    </div>
                )}

                <div className="flex-1 w-full h-full min-h-[250px] relative">
                    {isLoading ? (
                        <div className="flex items-center justify-center w-full h-full text-slate-400 text-sm">
                            Loading product breakdown...
                        </div>
                    ) : productSalesBreakdown?.length === 0 ? (
                        <div className="flex items-center justify-center w-full h-full text-slate-400 text-sm">
                            No product sales data available.
                        </div>
                    ) : (
                        <Doughnut
                            key={`product-sales-donut-${tenantTheme.accentHex}-${selectedProductName || 'all'}`}
                            data={donutChartData}
                            options={donutChartOptions}
                        />
                    )}
                </div>
            </CardContent>
        </Card>
    );
}