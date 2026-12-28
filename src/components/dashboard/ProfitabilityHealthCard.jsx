// src/components/dashboard/ProfitabilityHealthCard.jsx
import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import currency from 'currency.js';
import {
    TrendingUp,
    TrendingDown,
    AlertTriangle,
    ShieldCheck,
    Scale,
    Droplets,
    Users,
    Receipt,
    ArrowUpRight,
    Info,
    BarChart3,
    CalendarRange
} from 'lucide-react';
import { useProfitabilityHealth } from '../../hooks/useProfitabilityHealth';
import InlineWaterLoader from '../ui/InlineWaterLoader';

const formatPeso = (val) => {
    const num = Number(val) || 0;
    const formatted = currency(Math.abs(num), { symbol: '₱', precision: 2 }).format();
    return num < 0 ? `-${formatted}` : formatted;
};

const YEAR_OPTIONS = [2026, 2025, 2024];

const STATUS_CONFIG = {
    NET_LOSS: {
        badge: 'Yearly Net Loss',
        icon: TrendingDown,
        interpIcon: TrendingDown,
        interpBadge:
            'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/25',
        border: 'border-rose-300 dark:border-rose-800/80',
        bannerBg: 'bg-rose-50/90 dark:bg-rose-950/40',
        badgeCls: 'bg-rose-600 text-white',
        accentText: 'text-rose-700 dark:text-rose-300',
        summary: (d, periodLabel) =>
            `Yearly costs (${formatPeso(
                (d.cogs || 0) + (d.expenses || 0) + (d.incentives || 0)
            )}) exceeded gross sales (${formatPeso(d.grossSales)}) for ${periodLabel}.`
    },
    UTANG_CASH_TRAP: {
        badge: 'Paper Profit • Utang Cash Shortfall',
        icon: AlertTriangle,
        interpIcon: Scale,
        interpBadge:
            'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
        border: 'border-amber-300 dark:border-amber-800/80',
        bannerBg: 'bg-amber-50/90 dark:bg-amber-950/40',
        badgeCls: 'bg-amber-500 text-slate-950',
        accentText: 'text-amber-800 dark:text-amber-300',
        summary: (d, periodLabel) =>
            `${periodLabel} shows +${formatPeso(d.accrualNetProfit)} on paper, yet actual collected cash is ${formatPeso(
                d.realizedCashNet
            )} with ${formatPeso(d.periodUtangUnpaid)} still unpaid from that period.`
    },
    NEAR_BREAKEVEN: {
        badge: 'Thin Margin • Near Break-Even',
        icon: AlertTriangle,
        interpIcon: AlertTriangle,
        interpBadge:
            'bg-amber-500/15 text-amber-800 dark:text-amber-300 border-amber-500/30',
        border: 'border-amber-200 dark:border-amber-800/60',
        bannerBg: 'bg-amber-50/60 dark:bg-amber-950/25',
        badgeCls: 'bg-amber-500 text-slate-950',
        accentText: 'text-amber-700 dark:text-amber-300',
        summary: (d, periodLabel) =>
            `${periodLabel} is barely above cost (${d.netMarginPct}% net margin). Volume (${d.actualJugsPerDay} jugs/day) is close to the ${d.breakevenJugsPerDay} jugs/day break-even floor.`
    },
    HEALTHY: {
        badge: 'Shop Is Earning Cleanly (Yearly)',
        icon: ShieldCheck,
        interpIcon: TrendingUp,
        interpBadge:
            'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/25',
        border: 'border-emerald-200/90 dark:border-emerald-800/60',
        bannerBg: 'bg-emerald-50/60 dark:bg-emerald-950/25',
        badgeCls: 'bg-[#8DB600] text-white',
        accentText: 'text-emerald-700 dark:text-emerald-300',
        summary: (d, periodLabel) =>
            `${periodLabel} is profitable on both accrual (+${formatPeso(d.accrualNetProfit)}) and cash (+${formatPeso(
                d.realizedCashNet
            )}), averaging +${d.jugSurplusPerDay} jugs/day above break-even.`
    },
    NO_DATA: {
        badge: 'No Yearly Transactions Yet',
        icon: Info,
        interpIcon: BarChart3,
        interpBadge:
            'bg-slate-500/12 text-slate-700 dark:text-slate-300 border-slate-400/25',
        border: 'border-slate-200 dark:border-slate-800',
        bannerBg: 'bg-slate-50 dark:bg-slate-800/50',
        badgeCls: 'bg-slate-600 text-white',
        accentText: 'text-slate-600 dark:text-slate-300',
        summary: (_d, periodLabel) =>
            `No sales or expenses recorded for ${periodLabel} yet.`
    }
};

function buildInterpretation(data, periodLabel) {
    const gross = Number(data.grossSales || 0);
    const accrualNet = Number(data.accrualNetProfit || 0);
    const cashNet = Number(data.realizedCashNet || 0);
    const creditSales = Number(data.creditSales || 0);
    const unpaidPeriodUtang = Number(data.periodUtangUnpaid || 0);
    const totalUtang = Number(data.totalOutstandingUtang || 0);
    const actualJugs = Number(data.actualJugsPerDay || 0);
    const breakEvenJugs = Number(data.breakevenJugsPerDay || 0);
    const surplusJugs = Number(data.jugSurplusPerDay || 0);
    const marginPct = Number(data.netMarginPct || 0);
    const prevNet = Number(data.prevAccrualNetProfit || 0);

    const creditSharePct = gross > 0 ? Math.round((creditSales / gross) * 100) : 0;
    const cashGap = cashNet - accrualNet;
    const totalCosts =
        Number(data.cogs || 0) + Number(data.expenses || 0) + Number(data.incentives || 0);
    const costRatioPct = gross > 0 ? ((totalCosts / gross) * 100).toFixed(1) : null;

    const points = [];

    if (data.status === 'NO_DATA') {
        return {
            headline: `No baseline yet for ${periodLabel}`,
            verdict:
                'Once POS sales, COGS, and recurring expenses are logged, this panel will flag whether overhead outpaces refill volume or if credit sales are draining cash.',
            bullets: [
                'Verify that refill products have accurate cost_price values so unit margins are realistic.',
                'Ensure payroll and utility bills are recorded with count_to_expenses enabled.'
            ]
        };
    }

    let headline = 'Sustainable yearly earnings with healthy cash conversion';
    if (data.status === 'NET_LOSS') {
        headline = `Not earning on paper: ${formatPeso(Math.abs(accrualNet))} annual deficit`;
    } else if (data.status === 'UTANG_CASH_TRAP') {
        headline = 'Earning on paper, but losing cash to unpaid utang';
    } else if (data.status === 'NEAR_BREAKEVEN') {
        headline = 'Fragile buffer: operating close to break-even';
    }

    if (accrualNet < 0) {
        points.push(
            `Structural loss: Operating expenses, incentives, and product costs exceeded gross revenue by ${formatPeso(
                Math.abs(accrualNet)
            )} (${marginPct}% margin${costRatioPct ? `, ${costRatioPct}% cost-to-revenue` : ''}). Review recurring bills, payroll, and filter/maintenance spikes first.`
        );
    } else {
        points.push(
            `Revenue covers costs: Accrual profit is positive at ${formatPeso(accrualNet)} (${marginPct}% margin${costRatioPct ? `, ${costRatioPct}% cost-to-revenue` : ''}), meaning pricing and baseline overhead are workable if cash is actually collected.`
        );
    }

    if (cashGap < -500 || unpaidPeriodUtang > 0) {
        points.push(
            `Credit drag: ${creditSharePct}% of ${periodLabel} sales were on credit/utang, leaving ${formatPeso(
                unpaidPeriodUtang
            )} unpaid in-period (${formatPeso(totalUtang)} total customer balance). Cash net sits ${formatPeso(
                Math.abs(cashGap)
            )} ${cashGap < 0 ? 'below' : 'aligned with'} accrual profit.`
        );
    } else {
        points.push(
            `Collection discipline: Credit exposure is low (${creditSharePct}% of sales), so realized cash flow closely tracks reported sales.`
        );
    }

    if (breakEvenJugs > 0) {
        if (surplusJugs < 0) {
            points.push(
                `Volume shortfall: Averaging ${actualJugs} jugs/day falls ${formatPeso(
                    Math.abs(surplusJugs) * Number(data.avgJugMargin || 25)
                ).replace('.00', '')}-equivalent short (${Math.abs(
                    surplusJugs
                )} jugs/day below the ${breakEvenJugs}/day break-even mark).`
            );
        } else {
            points.push(
                `Volume cushion: Averaging ${actualJugs} jugs/day clears the ${breakEvenJugs}/day break-even threshold by +${surplusJugs} jugs/day.`
            );
        }
    }

    if (prevNet !== 0) {
        const diff = accrualNet - prevNet;
        points.push(
            `Year-over-year shift: Net profit is ${diff >= 0 ? 'up' : 'down'} ${formatPeso(
                Math.abs(diff)
            )} versus the prior year (${formatPeso(prevNet)}).`
        );
    }

    return {
        headline,
        verdict: points[0],
        bullets: points.slice(1)
    };
}

export default function ProfitabilityHealthCard({ enabled = true }) {
    const [mode, setMode] = useState('year');
    const [selectedYear, setSelectedYear] = useState(2026);
    const [goalMode, setGoalMode] = useState('breakeven'); // 'breakeven' | 'gain10'
    const { data, isLoading } = useProfitabilityHealth({
        mode,
        year: selectedYear,
        enabled
    });

    const periodLabel =
        mode === 'rolling365' ? 'Rolling 365 Days' : `FY ${data?.year ?? selectedYear}`;

    const interpretation = useMemo(
        () => (data ? buildInterpretation(data, periodLabel) : null),
        [data, periodLabel]
    );

    if (!enabled) return null;

    if (isLoading && !data) {
        return (
            <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200/90 dark:border-slate-800 p-4 shadow-2xs">
                <InlineWaterLoader
                    text="Analyzing yearly profitability & break-even..."
                    variant="neon-ring"
                    className="py-2 min-h-0"
                />
            </div>
        );
    }

    if (!data) return null;

    const cfg = STATUS_CONFIG[data.status] || STATUS_CONFIG.HEALTHY;
    const StatusIcon = cfg.icon;
    const InterpIcon = cfg.interpIcon || BarChart3;

    const breakevenRatio =
        data.breakevenJugsPerDay > 0
            ? Math.min(160, Math.round((data.actualJugsPerDay / data.breakevenJugsPerDay) * 100))
            : data.actualJugsPerDay > 0
                ? 100
                : 0;

    const totalCosts =
        Number(data.cogs || 0) +
        Number(data.expenses || 0) +
        Number(data.incentives || 0);

    const grossSales = Number(data.grossSales || 0);
    const costRatioPct = grossSales > 0 ? +((totalCosts / grossSales) * 100).toFixed(1) : null;
    const overheadDelta = grossSales - totalCosts;

    const yoyDelta =
        Number(data.prevAccrualNetProfit) !== 0
            ? (
                ((Number(data.accrualNetProfit) - Number(data.prevAccrualNetProfit)) /
                    Math.abs(Number(data.prevAccrualNetProfit))) *
                100
            ).toFixed(1)
            : null;

    const plan = data.target2027 || null;
    const targetDailySales =
        goalMode === 'gain10' ? plan?.gain10DailySales : plan?.breakEvenDailySales;
    const targetMonthlySales =
        goalMode === 'gain10' ? plan?.gain10MonthlySales : plan?.breakEvenMonthlySales;
    const targetDailyJugs =
        goalMode === 'gain10'
            ? Number(((plan?.breakEvenDailyJugs || 0) * 1.1).toFixed(1))
            : plan?.breakEvenDailyJugs;
    const targetMonthlyJugs =
        goalMode === 'gain10'
            ? Math.round((plan?.breakEvenMonthlyJugs || 0) * 1.1)
            : plan?.breakEvenMonthlyJugs;

    return (
        <section
            aria-label="Yearly Shop Profitability & Loss Diagnostic"
            className={`seaside-lift-card rounded-2xl bg-white dark:bg-slate-900 border ${cfg.border} p-3.5 sm:p-5 shadow-2xs space-y-4 transition-colors`}
        >
            {/* Header & Yearly Controls */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                <div className="flex flex-wrap items-center gap-2">
                    <span
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-black tracking-wide shadow-2xs ${cfg.badgeCls}`}
                    >
                        <StatusIcon className="w-3.5 h-3.5 shrink-0" />
                        <span>{cfg.badge}</span>
                    </span>
                    <span className="text-[11px] font-mono font-bold text-slate-500 dark:text-slate-400">
                        {data.startDate} → {data.endDate} (PHT • {data.windowDays}d)
                    </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    {mode === 'year' && (
                        <select
                            value={selectedYear}
                            onChange={(e) => setSelectedYear(Number(e.target.value))}
                            aria-label="Select fiscal year"
                            className="h-8 px-2.5 rounded-xl text-xs font-bold bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 border border-slate-200/80 dark:border-slate-700/80 cursor-pointer outline-none"
                        >
                            {YEAR_OPTIONS.map((yr) => (
                                <option key={yr} value={yr}>
                                    FY {yr}
                                </option>
                            ))}
                        </select>
                    )}

                    <div
                        className="inline-flex p-0.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700/80"
                        role="group"
                        aria-label="Yearly timeframe mode"
                    >
                        {[
                            { id: 'year', label: 'Calendar Year' },
                            { id: 'rolling365', label: 'Rolling 365d' }
                        ].map((opt) => (
                            <button
                                key={opt.id}
                                type="button"
                                onClick={() => setMode(opt.id)}
                                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    mode === opt.id
                                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-2xs'
                                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                                }`}
                            >
                                {opt.label}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {/* Plain-Language Diagnostic Summary Banner */}
            <div
                className={`p-3 rounded-xl ${cfg.bannerBg} border ${cfg.border} flex flex-col sm:flex-row sm:items-center justify-between gap-2.5`}
            >
                <p className={`text-xs sm:text-[13px] font-semibold leading-relaxed ${cfg.accentText}`}>
                    {cfg.summary(data, periodLabel)}
                </p>

                <div className="flex items-center gap-2 shrink-0">
                    {Number(data.totalOutstandingUtang) > 0 && (
                        <Link
                            href="/customer-management"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-amber-400 transition-colors"
                        >
                            <Users className="w-3.5 h-3.5 text-amber-500" />
                            <span>Collect Utang</span>
                            <ArrowUpRight className="w-3 h-3 opacity-75" />
                        </Link>
                    )}
                    <Link
                        href="/expenses"
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-[#8DB600] transition-colors"
                    >
                        <Receipt className="w-3.5 h-3.5 text-[#8DB600]" />
                        <span>Audit Expenses</span>
                        <ArrowUpRight className="w-3 h-3 opacity-75" />
                    </Link>
                </div>
            </div>

            {/* 3 Core Yearly Earning Pillars */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                            <span>1. Yearly Net Profit</span>
                        </span>
                        <span
                            className={`text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                data.accrualNetProfit >= 0
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            }`}
                        >
                            {data.netMarginPct}% margin
                        </span>
                    </div>

                    <div
                        className={`text-xl sm:text-2xl font-black font-mono ${
                            data.accrualNetProfit >= 0
                                ? 'text-slate-900 dark:text-white'
                                : 'text-rose-600 dark:text-rose-400'
                        }`}
                    >
                        {data.accrualNetProfit > 0
                            ? `+${formatPeso(data.accrualNetProfit)}`
                            : formatPeso(data.accrualNetProfit)}
                    </div>

                    <div className="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                        <span>
                            Gross:{' '}
                            <strong className="text-slate-700 dark:text-slate-200">
                                {formatPeso(data.grossSales)}
                            </strong>
                        </span>
                        <span>
                            {yoyDelta !== null
                                ? `YoY: ${Number(yoyDelta) >= 0 ? '+' : ''}${yoyDelta}%`
                                : `Costs: ${formatPeso(totalCosts)}`}
                        </span>
                    </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between gap-1">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Scale className="w-3.5 h-3.5 text-sky-500" />
                            <span>2. Cost vs. Revenue</span>
                        </span>
                        <span
                            className={`text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                costRatioPct !== null && costRatioPct <= 100
                                    ? 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
                                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            }`}
                        >
                            {costRatioPct !== null ? `${costRatioPct}% of sales` : 'No sales'}
                        </span>
                    </div>

                    <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white">
                        {formatPeso(totalCosts)}
                    </div>

                    <div className="space-y-1">
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                    costRatioPct !== null && costRatioPct > 100
                                        ? 'bg-rose-500'
                                        : 'bg-sky-500'
                                }`}
                                style={{
                                    width: `${costRatioPct !== null ? Math.min(100, costRatioPct) : 0}%`
                                }}
                            />
                        </div>
                        <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400">
                            <span>
                                Exp + Pay: {formatPeso(Number(data.expenses || 0) + Number(data.incentives || 0))}
                            </span>
                            <span>
                                {overheadDelta >= 0
                                    ? `Headroom: ${formatPeso(overheadDelta)}`
                                    : `Overrun: ${formatPeso(Math.abs(overheadDelta))}`}
                            </span>
                        </div>
                    </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-slate-50/90 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 flex flex-col justify-between gap-2">
                    <div className="flex items-center justify-between">
                        <span className="text-[10px] font-black uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                            <Droplets className="w-3.5 h-3.5 text-[#8DB600] dark:text-lime-400" />
                            <span>3. Yearly Break-Even</span>
                        </span>
                        <span
                            className={`text-[10.5px] font-mono font-bold px-2 py-0.5 rounded-md ${
                                data.jugSurplusPerDay >= 0
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                            }`}
                        >
                            {data.jugSurplusPerDay >= 0
                                ? `+${data.jugSurplusPerDay}/day`
                                : `${data.jugSurplusPerDay}/day`}
                        </span>
                    </div>

                    <div className="flex items-baseline justify-between gap-2">
                        <div className="text-xl sm:text-2xl font-black font-mono text-slate-900 dark:text-white">
                            {data.actualJugsPerDay}{' '}
                            <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
                                jugs/day
                            </span>
                        </div>
                        <span className="text-[11px] font-mono font-semibold text-slate-500 dark:text-slate-400">
                            Need {data.breakevenJugsPerDay}/day
                        </span>
                    </div>

                    <div className="space-y-1">
                        <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                            <div
                                className={`h-full rounded-full transition-all duration-500 ${
                                    data.actualJugsPerDay >= data.breakevenJugsPerDay
                                        ? 'bg-[#8DB600]'
                                        : 'bg-rose-500'
                                }`}
                                style={{ width: `${Math.min(100, breakevenRatio)}%` }}
                            />
                        </div>
                        <div className="flex items-center justify-between text-[10.5px] text-slate-500 dark:text-slate-400">
                            <span>Burn: {formatPeso(data.dailyOverheadBurn)}/day</span>
                            <span>~{formatPeso(data.avgJugMargin)}/jug</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Executive Interpretation */}
            {interpretation && (
                <div className="p-3.5 rounded-2xl bg-slate-50/70 dark:bg-slate-950/60 border border-slate-200/80 dark:border-slate-800 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] font-black uppercase tracking-wider text-slate-700 dark:text-slate-200">
                        <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[10px] font-black ${cfg.interpBadge}`}
                        >
                            <InterpIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>Interpretation</span>
                        </span>
                        <span className="normal-case tracking-normal font-extrabold text-xs text-slate-800 dark:text-slate-100">
                            {interpretation.headline}
                        </span>
                    </div>
                    <p className="text-xs text-slate-700 dark:text-slate-200 font-medium leading-relaxed">
                        {interpretation.verdict}
                    </p>
                    {interpretation.bullets.length > 0 && (
                        <ul className="space-y-1 text-[11.5px] text-slate-600 dark:text-slate-300">
                            {interpretation.bullets.map((line, i) => (
                                <li key={i} className="flex items-start gap-2 leading-snug">
                                    <span className="w-1.5 h-1.5 rounded-full bg-[#8DB600] dark:bg-lime-400 mt-1.5 shrink-0" />
                                    <span>{line}</span>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            )}

            {/* FY 2027 Readiness: Sales Needed Starting Jan 1, 2027 */}
            {plan && (
                <div className="p-3.5 rounded-2xl bg-sky-50/55 dark:bg-slate-950/75 border border-sky-200/80 dark:border-sky-900/60 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md bg-sky-500/15 text-sky-800 dark:text-sky-300 border border-sky-500/30 text-[10px] font-black uppercase tracking-wider">
                                <CalendarRange className="w-3.5 h-3.5 shrink-0" />
                                <span>FY 2027 Plan • From Jan 1, 2027</span>
                            </span>
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">
                                Sales needed for {goalMode === 'gain10' ? 'positive net gain (+10% buffer)' : 'break-even (₱0 net)'}
                            </span>
                        </div>

                        <div
                            className="inline-flex p-0.5 rounded-xl bg-white/90 dark:bg-slate-900 border border-slate-200/80 dark:border-slate-700/80 self-start sm:self-auto"
                            role="group"
                            aria-label="2027 target goal"
                        >
                            <button
                                type="button"
                                onClick={() => setGoalMode('breakeven')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                                    goalMode === 'breakeven'
                                        ? 'bg-[#8DB600] text-white shadow-2xs'
                                        : 'text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                Break-Even
                            </button>
                            <button
                                type="button"
                                onClick={() => setGoalMode('gain10')}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-all ${
                                    goalMode === 'gain10'
                                        ? 'bg-[#8DB600] text-white shadow-2xs'
                                        : 'text-slate-600 dark:text-slate-300'
                                }`}
                            >
                                +10% Net Gain
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                                    Daily Sales Target
                                </span>
                                <div className="text-lg sm:text-xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
                                    {formatPeso(targetDailySales)}
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400"> / day</span>
                                </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/25 shrink-0">
                                ~{targetDailyJugs} jugs/day
                            </span>
                        </div>

                        <div className="p-3 rounded-xl bg-white/90 dark:bg-slate-900/90 border border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-3">
                            <div>
                                <span className="text-[10px] font-black uppercase tracking-wider text-slate-400">
                                    Monthly Sales Target
                                </span>
                                <div className="text-lg sm:text-xl font-black font-mono text-slate-900 dark:text-white mt-0.5">
                                    {formatPeso(targetMonthlySales)}
                                    <span className="text-xs font-semibold text-slate-500 dark:text-slate-400"> / mo</span>
                                </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-lg text-[11px] font-mono font-bold bg-sky-500/12 text-sky-700 dark:text-sky-300 border border-sky-500/25 shrink-0">
                                ~{Number(targetMonthlyJugs || 0).toLocaleString()} jugs/mo
                            </span>
                        </div>
                    </div>

                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                        Calibrated from {periodLabel} overhead ({formatPeso(plan.dailyOverheadBurn)}/day) and {plan.grossMarginPct}% gross margin ratio. Once January 2027 orders start coming in, compare actual daily/monthly POS totals against these targets.
                    </p>
                </div>
            )}
        </section>
    );
}