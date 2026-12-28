// src/hooks/useProfitabilityHealth.js
import { useQuery } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';

const REFILL_PRODUCT_IDS = [2, 3, 30];
const REFILL_NAME_REGEX = /(refill|5-gal|5 gal|jug|slim|round)/i;
const AVG_DAYS_PER_MONTH = 365.25 / 12;

function getManilaNowParts() {
    const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).formatToParts(new Date());

    const map = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    return {
        year: Number(map.year),
        dateStr: `${map.year}-${map.month}-${map.day}`
    };
}

function getManilaDateString(offsetDays = 0) {
    const shifted = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
    return new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Manila',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
    }).format(shifted);
}

function attach2027Targets(payload) {
    const days = Math.max(1, Number(payload?.windowDays) || 365);
    const grossSales = Math.max(0, Number(payload?.grossSales) || 0);
    const cogs = Math.max(0, Number(payload?.cogs) || 0);
    const expenses = Math.max(0, Number(payload?.expenses) || 0);
    const incentives = Math.max(0, Number(payload?.incentives) || 0);
    const companyDebtOutflow = Math.max(0, Number(payload?.companyDebtOutflow) || 0);

    const totalOverhead = expenses + incentives + companyDebtOutflow;
    const dailyOverheadBurn = totalOverhead / days;
    const monthlyOverheadBurn = dailyOverheadBurn * AVG_DAYS_PER_MONTH;

    const rawMarginRatio = grossSales > 0 ? (grossSales - cogs) / grossSales : 0.9;
    const grossMarginRatio = Math.max(0.25, Math.min(1, rawMarginRatio));

    const breakEvenDailySales = dailyOverheadBurn / grossMarginRatio;
    const breakEvenMonthlySales = monthlyOverheadBurn / grossMarginRatio;

    const gain10DailySales = (dailyOverheadBurn * 1.1) / grossMarginRatio;
    const gain10MonthlySales = (monthlyOverheadBurn * 1.1) / grossMarginRatio;

    const avgJugPrice =
        Number(payload?.refillJugsSold) > 0 && grossSales > 0
            ? Math.max(15, Number(payload?.avgJugMargin || 25) + cogs / Math.max(1, Number(payload?.refillJugsSold)))
            : 25;

    const breakEvenDailyJugs = breakEvenDailySales / avgJugPrice;
    const breakEvenMonthlyJugs = breakEvenMonthlySales / avgJugPrice;

    return {
        ...payload,
        target2027: {
            year: 2027,
            startDate: '2027-01-01',
            baselineDays: days,
            grossMarginPct: +(grossMarginRatio * 100).toFixed(1),
            dailyOverheadBurn: +dailyOverheadBurn.toFixed(2),
            monthlyOverheadBurn: +monthlyOverheadBurn.toFixed(2),
            breakEvenDailySales: +breakEvenDailySales.toFixed(2),
            breakEvenMonthlySales: +breakEvenMonthlySales.toFixed(2),
            gain10DailySales: +gain10DailySales.toFixed(2),
            gain10MonthlySales: +gain10MonthlySales.toFixed(2),
            breakEvenDailyJugs: +breakEvenDailyJugs.toFixed(1),
            breakEvenMonthlyJugs: Math.round(breakEvenMonthlyJugs)
        }
    };
}

function buildDemoYearlyProfitability(year) {
    const grossSales = 782400;
    const paidSales = 689200;
    const creditSales = grossSales - paidSales;
    const expenses = 458000;
    const incentives = 28400;
    const cogs = 36200;
    const accrualNetProfit = grossSales - cogs - expenses - incentives;
    const periodUtangCollected = 54100;
    const realizedCashIn = paidSales + periodUtangCollected;
    const realizedCashOut = cogs + expenses + incentives;
    const realizedCashNet = realizedCashIn - realizedCashOut;
    const refillJugsSold = 28450;
    const avgJugMargin = 25;
    const days = 362;
    const dailyOverheadBurn = +((expenses + incentives) / days).toFixed(2);
    const breakevenJugsPerDay = +(dailyOverheadBurn / avgJugMargin).toFixed(1);
    const actualJugsPerDay = +(refillJugsSold / days).toFixed(1);

    return attach2027Targets({
        year,
        windowDays: days,
        startDate: `${year}-01-01`,
        endDate: getManilaDateString(0),
        status: 'HEALTHY',
        grossSales,
        prevGrossSales: 712000,
        paidSales,
        creditSales,
        cogs,
        expenses,
        incentives,
        companyDebtOutflow: 0,
        accrualNetProfit,
        prevAccrualNetProfit: 218400,
        netMarginPct: +((accrualNetProfit / grossSales) * 100).toFixed(1),
        realizedCashIn,
        realizedCashOut,
        realizedCashNet,
        periodUtangIncurred: creditSales,
        periodUtangUnpaid: creditSales - periodUtangCollected,
        periodUtangCollected,
        totalOutstandingUtang: 11450,
        unpaidDebtorCount: 14,
        refillJugsSold,
        prevRefillJugsSold: 26100,
        avgJugMargin,
        dailyOverheadBurn,
        breakevenJugsPerDay,
        actualJugsPerDay,
        jugSurplusPerDay: +(actualJugsPerDay - breakevenJugsPerDay).toFixed(1)
    });
}

async function computeYearlyClientFallback(mode, year) {
    const { year: currentManilaYear, dateStr: todayStr } = getManilaNowParts();
    const targetYear = mode === 'rolling365' ? null : (year || currentManilaYear);

    const startDate =
        mode === 'rolling365' ? getManilaDateString(-364) : `${targetYear}-01-01`;
    const endDate =
        mode === 'rolling365' || targetYear === currentManilaYear
            ? todayStr
            : `${targetYear}-12-31`;

    const startIso = new Date(`${startDate}T00:00:00+08:00`).toISOString();
    const endIso = new Date(`${endDate}T23:59:59.999+08:00`).toISOString();

    const startMs = new Date(`${startDate}T00:00:00+08:00`).getTime();
    const endMs = new Date(`${endDate}T23:59:59.999+08:00`).getTime();
    const days = Math.max(1, Math.round((endMs - startMs) / (24 * 60 * 60 * 1000)) + 1);

    const [salesRes, expensesRes, incentivesRes, utangRes, customersRes] = await Promise.all([
        supabase
            .from('sales')
            .select('id, totalamount, paymentmethod, status, saletimestamp, sale_items(product_id, product_name, quantity, subtotal, cost_at_sale)')
            .gte('saletimestamp', startIso)
            .lte('saletimestamp', endIso),
        supabase
            .from('expenses')
            .select('amount, count_to_expenses')
            .eq('count_to_expenses', true)
            .gte('expense_date', startIso)
            .lte('expense_date', endIso),
        supabase
            .from('incentives')
            .select('final_amount')
            .gte('payout_date', startIso)
            .lte('payout_date', endIso),
        supabase
            .from('customer_debts')
            .select('amount, remaining_balance')
            .gte('incurred_at', startIso)
            .lte('incurred_at', endIso),
        supabase
            .from('customers')
            .select('credit_balance, is_active')
            .gt('credit_balance', 0)
    ]);

    const validSales = (salesRes.data || []).filter(
        (s) => !['voided', 'refunded', 'cancelled'].includes(String(s.status || '').toLowerCase())
    );

    let grossSales = 0;
    let paidSales = 0;
    let creditSales = 0;
    let cogs = 0;
    let refillJugsSold = 0;
    let refillRevenue = 0;
    let refillCogs = 0;

    validSales.forEach((s) => {
        const amt = Number(s.totalamount) || 0;
        const pm = String(s.paymentmethod || 'cash').toLowerCase();
        grossSales += amt;
        if (pm === 'credit' || pm === 'utang') {
            creditSales += amt;
        } else {
            paidSales += amt;
        }

        (s.sale_items || []).forEach((item) => {
            const qty = Number(item.quantity) || 0;
            const itemCost = qty * (Number(item.cost_at_sale) || 0);
            cogs += itemCost;

            const isRefill =
                REFILL_PRODUCT_IDS.includes(Number(item.product_id)) ||
                REFILL_NAME_REGEX.test(String(item.product_name || ''));

            if (isRefill) {
                refillJugsSold += qty;
                refillRevenue += Number(item.subtotal) || 0;
                refillCogs += itemCost;
            }
        });
    });

    const expenses = (expensesRes.data || []).reduce((sum, e) => sum + (Number(e.amount) || 0), 0);
    const incentives = (incentivesRes.data || []).reduce((sum, i) => sum + (Number(i.final_amount) || 0), 0);

    let periodUtangIncurred = 0;
    let periodUtangUnpaid = 0;
    let periodUtangCollected = 0;
    (utangRes.data || []).forEach((d) => {
        const amt = Number(d.amount) || 0;
        const rem = Math.max(0, Number(d.remaining_balance) || 0);
        periodUtangIncurred += amt;
        periodUtangUnpaid += rem;
        periodUtangCollected += Math.max(0, amt - rem);
    });

    const activeDebtors = (customersRes.data || []).filter((c) => c.is_active !== false);
    const totalOutstandingUtang = activeDebtors.reduce(
        (sum, c) => sum + Math.max(0, Number(c.credit_balance) || 0),
        0
    );

    const accrualNetProfit = grossSales - cogs - expenses - incentives;
    const realizedCashIn = paidSales + periodUtangCollected;
    const realizedCashOut = cogs + expenses + incentives;
    const realizedCashNet = realizedCashIn - realizedCashOut;

    const netMarginPct =
        grossSales > 0
            ? +((accrualNetProfit / grossSales) * 100).toFixed(1)
            : expenses + incentives > 0
                ? -100
                : 0;

    const avgJugMargin =
        refillJugsSold > 0 && refillRevenue - refillCogs > 0
            ? +((refillRevenue - refillCogs) / refillJugsSold).toFixed(2)
            : 25;

    const dailyOverheadBurn = +((expenses + incentives) / days).toFixed(2);
    const breakevenJugsPerDay =
        avgJugMargin > 0 ? +(dailyOverheadBurn / avgJugMargin).toFixed(1) : 0;
    const actualJugsPerDay = +(refillJugsSold / days).toFixed(1);
    const jugSurplusPerDay = +(actualJugsPerDay - breakevenJugsPerDay).toFixed(1);

    let status = 'HEALTHY';
    if (grossSales === 0 && expenses === 0) status = 'NO_DATA';
    else if (accrualNetProfit < 0) status = 'NET_LOSS';
    else if (accrualNetProfit >= 0 && realizedCashNet < 0) status = 'UTANG_CASH_TRAP';
    else if (netMarginPct < 12 || actualJugsPerDay < breakevenJugsPerDay) status = 'NEAR_BREAKEVEN';

    return attach2027Targets({
        year: targetYear || currentManilaYear,
        windowDays: days,
        startDate,
        endDate,
        status,
        grossSales,
        prevGrossSales: 0,
        paidSales,
        creditSales,
        cogs,
        expenses,
        incentives,
        companyDebtOutflow: 0,
        accrualNetProfit,
        prevAccrualNetProfit: 0,
        netMarginPct,
        realizedCashIn,
        realizedCashOut,
        realizedCashNet,
        periodUtangIncurred,
        periodUtangUnpaid,
        periodUtangCollected,
        totalOutstandingUtang,
        unpaidDebtorCount: activeDebtors.length,
        refillJugsSold,
        prevRefillJugsSold: 0,
        avgJugMargin,
        dailyOverheadBurn,
        breakevenJugsPerDay,
        actualJugsPerDay,
        jugSurplusPerDay
    });
}

export function useProfitabilityHealth({ mode = 'year', year = 2026, enabled = true } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    const { year: currentYear } = getManilaNowParts();
    const resolvedYear = year || currentYear;

    return useQuery({
        queryKey: ['shop-profitability-health-yearly', mode, resolvedYear, isDemo],
        enabled: Boolean(enabled) || isDemo,
        staleTime: 1000 * 60 * 5,
        queryFn: async () => {
            if (isDemo) {
                return buildDemoYearlyProfitability(resolvedYear);
            }

            const { data, error } = await supabase.rpc('get_shop_profitability_health_yearly', {
                p_year: mode === 'rolling365' ? null : Number(resolvedYear),
                p_refill_product_ids: REFILL_PRODUCT_IDS
            });

            if (!error && data) {
                return attach2027Targets(data);
            }

            return computeYearlyClientFallback(mode, resolvedYear);
        }
    });
}