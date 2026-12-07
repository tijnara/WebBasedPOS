// src/components/dashboard/PeriodComparisonCard.jsx
import React, { useState, useMemo, useEffect } from 'react';
import dynamic from 'next/dynamic';
import './chartSetup';
import { Card, CardHeader, CardContent } from '../ui';
import { BarChart3 } from 'lucide-react';

const Bar = dynamic(() => import('react-chartjs-2').then((mod) => mod.Bar), {
    ssr: false,
    loading: () => <div className="flex items-center justify-center h-full text-slate-400 text-sm">Loading Comparison Chart...</div>
});

const FALLBACK_HEX = '#6abf45';
const FALLBACK_RGB = '106, 191, 69';

function readTenantChartColors() {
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

export default function PeriodComparisonCard({ monthlyGrowthData, weeklyGrowthData }) {
    const [periodGraphMode, setPeriodGraphMode] = useState('revenue');
    const [themeColors, setThemeColors] = useState(readTenantChartColors);

    useEffect(() => {
        setThemeColors(readTenantChartColors());
        if (typeof MutationObserver === 'undefined' || typeof document === 'undefined') return;
        const observer = new MutationObserver(() => {
            setThemeColors(readTenantChartColors());
        });
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class', 'style'],
        });
        return () => observer.disconnect();
    }, [periodGraphMode]);

    const mThisSales = Number(monthlyGrowthData?.thisMonthSales) || 0;
    const mLastSales = Number(monthlyGrowthData?.lastMonthSales) || 0;
    const mThisGal = Number(monthlyGrowthData?.thisMonthGallons) || 0;
    const mLastGal = Number(monthlyGrowthData?.lastMonthGallons) || 0;

    const wThisSales = Number(weeklyGrowthData?.thisWeekSales) || 0;
    const wLastSales = Number(weeklyGrowthData?.lastWeekSales) || 0;
    const wThisGal = Number(weeklyGrowthData?.thisWeekGallons) || 0;
    const wLastGal = Number(weeklyGrowthData?.lastWeekGallons) || 0;

    const periodComparisonBarData = useMemo(() => {
        const isRev = periodGraphMode === 'revenue';
        const currentFill = isRev
            ? themeColors.accentHex
            : `rgba(${themeColors.rgbTuple}, 0.78)`;
        const previousFill = themeColors.isDark
            ? 'rgba(148, 163, 184, 0.28)'
            : '#cbd5e1';

        return {
            labels: ['Monthly Analysis', 'Weekly Analysis'],
            datasets: [
                {
                    label: 'Current Period',
                    data: isRev ? [mThisSales, wThisSales] : [mThisGal, wThisGal],
                    backgroundColor: currentFill,
                    borderRadius: 6,
                    barPercentage: 0.55,
                    categoryPercentage: 0.65
                },
                {
                    label: 'Previous Period',
                    data: isRev ? [mLastSales, wLastSales] : [mLastGal, wLastGal],
                    backgroundColor: previousFill,
                    borderRadius: 6,
                    barPercentage: 0.55,
                    categoryPercentage: 0.65
                }
            ]
        };
    }, [periodGraphMode, themeColors, mThisSales, wThisSales, mLastSales, wLastSales, mThisGal, wThisGal, mLastGal, wLastGal]);

    const periodComparisonBarOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                align: 'end',
                labels: { usePointStyle: true, boxWidth: 8, color: '#64748b', font: { family: 'Inter', weight: '600', size: 12 } }
            },
            tooltip: {
                backgroundColor: 'rgba(15, 23, 42, 0.95)',
                titleColor: '#fff',
                bodyColor: '#cbd5e1',
                padding: 12,
                cornerRadius: 8,
                callbacks: {
                    label: (context) => {
                        const val = context.parsed.y;
                        const formatted = periodGraphMode === 'revenue'
                            ? `₱${Number(val).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                            : `${Number(val).toLocaleString()} gal`;
                        return ` ${context.dataset.label}: ${formatted}`;
                    }
                }
            }
        },
        scales: {
            x: {
                grid: { display: false },
                ticks: { color: '#64748b', font: { weight: '600', size: 12 } }
            },
            y: {
                beginAtZero: true,
                grid: { color: 'rgba(241, 245, 249, 0.8)' },
                ticks: {
                    color: '#64748b',
                    font: { size: 11 },
                    callback: (val) => periodGraphMode === 'revenue' ? `₱${(val / 1000).toFixed(0)}k` : `${val} gal`
                }
            }
        }
    };

    const activeLabelColor = themeColors.isDark ? themeColors.accentHex : themeColors.textHex;

    return (
        <Card className="h-full shadow-2xs flex flex-col bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800 rounded-2xl">
            <CardHeader className="bg-transparent pb-0 flex flex-row items-center justify-between">
                <div className="flex items-center gap-2">
                    <BarChart3 className="w-4 h-4" style={{ color: activeLabelColor }} />
                    <h3 className="font-bold text-slate-800 dark:text-white text-base">Period Comparison</h3>
                </div>
                <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
                    <button
                        type="button"
                        onClick={() => setPeriodGraphMode('revenue')}
                        style={periodGraphMode === 'revenue' ? { color: activeLabelColor } : undefined}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${periodGraphMode === 'revenue' ? 'bg-white dark:bg-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                    >
                        Revenue
                    </button>
                    <button
                        type="button"
                        onClick={() => setPeriodGraphMode('gallons')}
                        style={periodGraphMode === 'gallons' ? { color: activeLabelColor } : undefined}
                        className={`px-2.5 py-1 rounded-md font-bold transition-all cursor-pointer ${periodGraphMode === 'gallons' ? 'bg-white dark:bg-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'}`}
                    >
                        Gallons
                    </button>
                </div>
            </CardHeader>
            <CardContent className="p-4 pt-3 flex-1 flex flex-col w-full h-full">
                <div className="flex-1 w-full h-full min-h-[280px] sm:min-h-[300px]">
                    <Bar
                        key={`comparison-bar-${periodGraphMode}-${themeColors.accentHex}`}
                        data={periodComparisonBarData}
                        options={periodComparisonBarOptions}
                    />
                </div>
            </CardContent>
        </Card>
    );
}