// src/components/reports/ReportKpiAndTabs.jsx
import React from 'react';
import {
    BarChart3,
    Droplets,
    TrendingUp,
    Receipt,
    Repeat,
    UserX
} from 'lucide-react';
import { ExecutiveKpiCard, formatCurrency } from './reportPageHelpers';

export default function ReportKpiAndTabs({
                                             monthlyGrowthData,
                                             isMonthlyGrowthLoading,
                                             monthComparisonRange,
                                             weeklyGrowthData,
                                             isWeeklyGrowthLoading,
                                             weekComparisonRange,
                                             isDemo,
                                             activeTab,
                                             onTabChange,
                                             totalSalesCount
                                         }) {
    return (
        <>
            <div id="tour-report-kpis" className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-4">
                <ExecutiveKpiCard
                    title="Monthly Sales"
                    isLoading={isMonthlyGrowthLoading}
                    isDemo={isDemo}
                    value={formatCurrency(monthlyGrowthData?.thisMonthSales || 0)}
                    previousValue={formatCurrency(monthlyGrowthData?.lastMonthSales || 0)}
                    comparisonRange={monthComparisonRange}
                    percentage={Math.abs(monthlyGrowthData?.salesGrowth || 0)}
                    isPositive={
                        (monthlyGrowthData?.thisMonthSales || 0) >=
                        (monthlyGrowthData?.lastMonthSales || 0)
                    }
                    icon={TrendingUp}
                    accent="lime"
                />

                <ExecutiveKpiCard
                    title="Monthly Volume"
                    isLoading={isMonthlyGrowthLoading}
                    isDemo={isDemo}
                    value={`${(monthlyGrowthData?.thisMonthGallons || 0).toLocaleString()} gal`}
                    previousValue={`${(monthlyGrowthData?.lastMonthGallons || 0).toLocaleString()} gal`}
                    comparisonRange={monthComparisonRange}
                    percentage={Math.abs(monthlyGrowthData?.gallonsGrowth || 0)}
                    isPositive={
                        (monthlyGrowthData?.thisMonthGallons || 0) >=
                        (monthlyGrowthData?.lastMonthGallons || 0)
                    }
                    icon={Droplets}
                    accent="cyan"
                />

                <ExecutiveKpiCard
                    title="Weekly Sales"
                    isLoading={isWeeklyGrowthLoading}
                    isDemo={isDemo}
                    value={formatCurrency(weeklyGrowthData?.thisWeekSales || 0)}
                    previousValue={formatCurrency(weeklyGrowthData?.lastWeekSales || 0)}
                    comparisonRange={weekComparisonRange}
                    percentage={Math.abs(weeklyGrowthData?.salesGrowth || 0)}
                    isPositive={
                        (weeklyGrowthData?.thisWeekSales || 0) >=
                        (weeklyGrowthData?.lastWeekSales || 0)
                    }
                    icon={BarChart3}
                    accent="emerald"
                />

                <ExecutiveKpiCard
                    title="Weekly Volume"
                    isLoading={isWeeklyGrowthLoading}
                    isDemo={isDemo}
                    value={`${(weeklyGrowthData?.thisWeekGallons || 0).toLocaleString()} gal`}
                    previousValue={`${(weeklyGrowthData?.lastWeekGallons || 0).toLocaleString()} gal`}
                    comparisonRange={weekComparisonRange}
                    percentage={Math.abs(weeklyGrowthData?.gallonsGrowth || 0)}
                    isPositive={
                        (weeklyGrowthData?.thisWeekGallons || 0) >=
                        (weeklyGrowthData?.lastWeekGallons || 0)
                    }
                    icon={Droplets}
                    accent="blue"
                />
            </div>

            <div
                id="tour-report-tabs"
                className="flex bg-white dark:bg-slate-900 p-1 rounded-2xl w-full sm:w-max border border-slate-200 dark:border-slate-800 shadow-2xs"
            >
                <button
                    type="button"
                    onClick={() => onTabChange('sales')}
                    className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        activeTab === 'sales'
                            ? 'bg-[#8DB600] text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                >
                    <Receipt className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Sales Report</span>
                    <span
                        className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-black ${
                            activeTab === 'sales'
                                ? 'bg-black/20 text-white'
                                : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                        }`}
                    >
                        {totalSalesCount}
                    </span>
                </button>

                <button
                    type="button"
                    onClick={() => onTabChange('frequent')}
                    className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        activeTab === 'frequent'
                            ? 'bg-[#8DB600] text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                >
                    <Repeat className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Frequent Orders</span>
                </button>

                <button
                    type="button"
                    onClick={() => onTabChange('inactive')}
                    className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 text-xs font-extrabold rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                        activeTab === 'inactive'
                            ? 'bg-[#8DB600] text-white shadow-xs'
                            : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                    }`}
                >
                    <UserX className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">Dropped Off</span>
                </button>
            </div>
        </>
    );
}