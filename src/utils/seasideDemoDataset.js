// src/utils/seasideDemoDataset.js
import { format, startOfWeek, endOfWeek, subDays, subWeeks } from 'date-fns';

const MANILA_TZ = 'Asia/Manila';

export function getDemoManilaAnchorDate() {
    return new Date('2026-12-16T08:19:00+08:00');
}

export function buildSeasideDemoOperation(anchorDate = getDemoManilaAnchorDate()) {
    const weekStart = startOfWeek(anchorDate, { weekStartsOn: 1 }); // Mon Dec 14, 2026
    const weekEnd = endOfWeek(anchorDate, { weekStartsOn: 1 });     // Sun Dec 20, 2026
    const prevWeekStart = subWeeks(weekStart, 1);                    // Mon Dec 7, 2026

    const todayStr = format(anchorDate, 'yyyy-MM-dd');                // 2026-12-16
    const yesterdayStr = format(subDays(anchorDate, 1), 'yyyy-MM-dd'); // 2026-12-15

    const dailyPlan = [
        { dayOffset: 0, label: 'Mon', revenue: 2150.0, gallons: 74, orders: 11 },
        { dayOffset: 1, label: 'Tue', revenue: 2896.5, gallons: 98, orders: 15 },
        { dayOffset: 2, label: 'Wed', revenue: 3160.46, gallons: 112, orders: 18 },
        { dayOffset: 3, label: 'Thu', revenue: 2420.0, gallons: 84, orders: 13 },
        { dayOffset: 4, label: 'Fri', revenue: 2690.0, gallons: 92, orders: 14 },
        { dayOffset: 5, label: 'Sat', revenue: 2103.04, gallons: 72, orders: 12 },
        { dayOffset: 6, label: 'Sun', revenue: 0, gallons: 0, orders: 0 }
    ];

    const customerProfiles = [
        { name: 'Aling Rosa Eatery', address: 'Purok 2, Brgy. Laois', phone: '0917 812 3401', credit: 450 },
        { name: 'Laois Sunrise Bakery', address: 'National Hwy, Brgy. Laois', phone: '0927 640 1188', credit: 780 },
        { name: 'Marco Villanueva', address: 'Sitio Centro, Brgy. Dulacac', phone: '0918 554 9021', credit: 0 },
        { name: 'Clarissa Mendoza', address: 'Purok 5, Brgy. Poblacion', phone: '0995 310 7742', credit: 0 },
        { name: 'Ramon & Tessa Clinic', address: 'RHU Road, Labrador', phone: '0917 492 6610', credit: 325 },
        { name: 'Bombay Store', address: 'Poblacion, Labrador', phone: '0919 884 5120', credit: 600 },
        { name: 'Jimmy Dela Cruz', address: 'Laois, Labrador', phone: '0908 771 2093', credit: 0 },
        { name: 'Brgy. Laois Hall', address: 'Purok 1, Brgy. Laois', phone: '0917 204 8812', credit: 0 }
    ];

    const sales = [];
    let saleSeq = 8000;

    dailyPlan.forEach((day) => {
        if (day.orders === 0) return;
        const baseDate = new Date(
            `${format(subDays(weekEnd, 6 - day.dayOffset), 'yyyy-MM-dd')}T00:00:00+08:00`
        );

        let allocated = 0;
        for (let i = 0; i < day.orders; i += 1) {
            saleSeq += 1;
            const isLast = i === day.orders - 1;
            const remaining = Number((day.revenue - allocated).toFixed(2));
            const rawSlice = isLast
                ? remaining
                : Math.min(remaining, Math.max(50, Math.round((day.revenue / day.orders) * (0.75 + ((i * 19) % 50) / 100))));
            const txTotal = Number(rawSlice.toFixed(2));
            allocated = Number((allocated + txTotal).toFixed(2));

            const cust = customerProfiles[(day.dayOffset * 5 + i) % customerProfiles.length];
            const hour = 8 + ((i * 3 + day.dayOffset * 2) % 9);
            const minute = (i * 13 + day.dayOffset * 7) % 60;
            const txDate = new Date(baseDate);
            txDate.setHours(hour, minute, 0, 0);

            const unitPrice = i % 3 === 1 ? 30 : 25;
            const qty = Math.max(1, Math.round(txTotal / unitPrice));
            const method = i % 5 === 2 ? 'Credit' : i % 4 === 1 ? 'GCash' : 'Cash';

            sales.push({
                id: saleSeq,
                customerName: cust.name,
                customername: cust.name,
                customerAddress: cust.address,
                totalAmount: txTotal,
                totalamount: txTotal,
                paymentMethod: method,
                paymentmethod: method,
                status: method === 'Credit' ? 'Unpaid' : 'Completed',
                saleTimestamp: txDate.toISOString(),
                saletimestamp: txDate.toISOString(),
                createdBy: i % 2 === 0 ? 'Demo User' : 'Demo Cashier',
                items: [
                    {
                        product_name:
                            unitPrice === 30
                                ? 'Alkaline Mineral Refill (20L)'
                                : 'Purified Water Refill (20L)',
                        quantity: qty,
                        price_at_sale: unitPrice,
                        subtotal: txTotal
                    }
                ]
            });
        }
    });

    const expenses = [
        {
            id: 601,
            category: 'Electricity',
            description: 'RO Purification & Tube Ice Plant Power (Dec Week 3)',
            amount: 1450.0,
            expense_date: `${todayStr}T08:00:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        },
        {
            id: 602,
            category: 'Fuel & Delivery',
            description: 'Delivery Multicab #1 Route Fuel (Laois & Labrador)',
            amount: 820.0,
            expense_date: `${todayStr}T09:15:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        },
        {
            id: 603,
            category: 'Supplies',
            description: '20L Tamper-Evident Caps, Shrink Seals & Ozone Sanitizer',
            amount: 1140.0,
            expense_date: `${yesterdayStr}T14:20:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        },
        {
            id: 604,
            category: 'Salary',
            employee_name: 'Demo Cashier',
            description: 'Station & Delivery Crew Weekly Payout',
            amount: 2450.0,
            expense_date: `${yesterdayStr}T17:00:00+08:00`,
            count_to_expenses: true,
            staff_name: 'Demo User'
        }
    ];

    const scannedLogs = [
        {
            id: 7101,
            image_url: '/seaside.png',
            delivery_date: todayStr,
            items_count: 4,
            total_amount: 1120.0,
            scanned_by_name: 'Demo User',
            created_at: `${todayStr}T07:50:00+08:00`,
            items_snapshot: [
                { customer_name: 'Aling Rosa Eatery', product_name: 'Purified Water Refill (20L)', quantity: 16, unit_price: 25, total_amount: 400, payment_method: 'Credit' },
                { customer_name: 'Laois Sunrise Bakery', product_name: 'Purified Water Refill (20L)', quantity: 14, unit_price: 25, total_amount: 350, payment_method: 'Cash' },
                { customer_name: 'Marco Villanueva', product_name: 'Alkaline Mineral Refill (20L)', quantity: 7, unit_price: 30, total_amount: 210, payment_method: 'Cash' },
                { customer_name: 'Clarissa Mendoza', product_name: 'Purified Tube Ice (5kg)', quantity: 4, unit_price: 40, total_amount: 160, payment_method: 'GCash' }
            ]
        },
        {
            id: 7102,
            image_url: '/seaside.png',
            delivery_date: yesterdayStr,
            items_count: 3,
            total_amount: 890.0,
            scanned_by_name: 'Demo Cashier',
            created_at: `${yesterdayStr}T16:10:00+08:00`,
            items_snapshot: [
                { customer_name: 'Bombay Store', product_name: 'Purified Water Refill (20L)', quantity: 18, unit_price: 25, total_amount: 450, payment_method: 'Credit' },
                { customer_name: 'Ramon & Tessa Clinic', product_name: 'Alkaline Mineral Refill (20L)', quantity: 8, unit_price: 30, total_amount: 240, payment_method: 'Cash' },
                { customer_name: 'Jimmy Dela Cruz', product_name: 'Purified Water Refill (20L)', quantity: 8, unit_price: 25, total_amount: 200, payment_method: 'Cash' }
            ]
        },
        {
            id: 7103,
            image_url: '/seaside.png',
            delivery_date: format(subDays(anchorDate, 9), 'yyyy-MM-dd'),
            items_count: 3,
            total_amount: 975.0,
            scanned_by_name: 'Demo User',
            created_at: `${format(subDays(anchorDate, 9), 'yyyy-MM-dd')}T15:30:00+08:00`,
            items_snapshot: [
                { customer_name: 'Brgy. Laois Hall', product_name: 'Purified Water Refill (20L)', quantity: 15, unit_price: 25, total_amount: 375, payment_method: 'Cash' },
                { customer_name: 'Laois Sunrise Bakery', product_name: 'Alkaline Mineral Refill (20L)', quantity: 20, unit_price: 30, total_amount: 600, payment_method: 'Credit' }
            ]
        }
    ];

    const maintenance = {
        trackingData: {
            1: subDays(anchorDate, 10).toISOString(),
            2: subDays(anchorDate, 10).toISOString(),
            3: subDays(anchorDate, 10).toISOString(),
            4: subDays(anchorDate, 10).toISOString(),
            'demo-veh-1': subDays(anchorDate, 45).toISOString()
        },
        usageData: {
            1: 420,
            2: 420,
            3: 420,
            4: 420
        },
        vehicles: [
            {
                id: 'demo-veh-1',
                name: 'Delivery Multicab #1',
                lifespan_days: 180,
                lifespan_months: 6,
                purpose: 'Change engine oil, brake check & tune-up',
                created_at: subDays(anchorDate, 45).toISOString()
            }
        ],
        history: [
            {
                id: 'demo-hist-1',
                item_id: '1',
                item_type: 'filter',
                replaced_at: subDays(anchorDate, 10).toISOString(),
                replaced_by: 'demo-user'
            },
            {
                id: 'demo-hist-2',
                item_id: 'water_test',
                item_type: 'water_test',
                replaced_at: subDays(anchorDate, 15).toISOString(),
                replaced_by: 'demo-user'
            }
        ],
        waterTestSchedule: {
            id: 1,
            next_test_date: '2026-12-31',
            test_time: '09:00',
            interval_days: 30,
            test_type: 'Monthly Bacteriological & Physico-Chemical Test',
            notes: 'Water quality parameters are normal (TDS 002 PPM). Prepare sterile sample bottles prior to scheduled lab testing.',
            last_tested_at: subDays(anchorDate, 15).toISOString()
        }
    };

    return {
        timeZone: MANILA_TZ,
        weekStart,
        weekEnd,
        prevWeekStart,
        todayStr,
        dailyPlan,
        customers: customerProfiles,
        sales,
        expenses,
        scannedLogs,
        maintenance
    };
}