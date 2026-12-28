// src/components/salary/SalaryHistoryCard.jsx
import React, { useState } from 'react';
import currency from 'currency.js';
import {
    Card, CardHeader, CardContent, Button, Input, Select,
    Table, TableHeader, TableRow, TableHead, TableBody, TableCell
} from '../ui';
import InlineWaterLoader from '../ui/InlineWaterLoader';
import { formatInTimeZone, toDate } from 'date-fns-tz';
import { ChevronLeft, ChevronRight, Calendar, FileDown, Loader2, ChevronDown, ChevronUp } from 'lucide-react';

const TIME_ZONE = 'Asia/Manila';

const toNum = (val) => {
    const n = currency(val ?? 0).value;
    return Number.isFinite(n) ? n : 0;
};

const formatPeso = (val) => currency(toNum(val), { symbol: '₱' }).format();

const formatPhpPdf = (val) => {
    const num = toNum(val);
    return `${num < 0 ? '-' : ''}PHP ${Math.abs(num).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

const formatManilaDateTime = (rawDate, pattern = 'EEE, MMM d, yyyy h:mm a') => {
    if (!rawDate) return 'N/A';
    const str = String(rawDate).trim();
    const ymdOnly = str.match(/^(\d{4}-\d{2}-\d{2})$/);
    const candidate = ymdOnly ? `${ymdOnly[1]}T12:00:00+08:00` : str;
    const parsed = toDate(candidate, { timeZone: TIME_ZONE });
    if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) {
        return 'N/A';
    }
    return formatInTimeZone(parsed, TIME_ZONE, pattern);
};

// Helper to split a salary record into separate Base Salary and Excess Bonus line items
const splitSalaryRecord = (record) => {
    const totalAmount = toNum(record?.amount);
    const description = (record?.description || 'Salary Payout').trim();
    const recordDate = record?.expense_date || record?.date;
    const isDeduction =
        totalAmount < 0 ||
        description.toLowerCase().includes('deduction') ||
        description.toLowerCase().includes('bale');

    const match = description.match(/Excess Bonus\s*\((.*?)=\s*([0-9.,]+)\)/i);

    if (match && !isDeduction) {
        const bonusFormula = match[1].trim();
        const bonusAmount = parseFloat(match[2].replace(/,/g, '')) || 0;
        const baseAmount = Math.max(0, totalAmount - bonusAmount);

        let cleanBaseDesc = description
            .replace(/(\+?\s*Excess Bonus\s*\(.*?\))/i, '')
            .trim();
        if (!cleanBaseDesc || cleanBaseDesc === '+') cleanBaseDesc = 'Salary Payout';

        const bonusDesc = bonusFormula ? `Excess Bonus (${bonusFormula})` : 'Excess Bonus';

        return [
            {
                id: `${record.id}-base`,
                date: recordDate,
                description: cleanBaseDesc,
                amount: baseAmount,
                isBonus: false,
                isDeduction: false,
            },
            {
                id: `${record.id}-bonus`,
                date: recordDate,
                description: bonusDesc,
                amount: bonusAmount,
                isBonus: true,
                isDeduction: false,
            },
        ];
    }

    const altMatch = description.match(/Excess Bonus(?:\s*-\s*|\s*:\s*|\s+)([0-9.,]+)/i);
    if (altMatch && description.toLowerCase().includes('salary') && !isDeduction) {
        const bonusAmount = parseFloat(altMatch[1].replace(/,/g, '')) || 0;
        const baseAmount = Math.max(0, totalAmount - bonusAmount);
        return [
            {
                id: `${record.id}-base`,
                date: recordDate,
                description: 'Salary Payout',
                amount: baseAmount,
                isBonus: false,
                isDeduction: false,
            },
            {
                id: `${record.id}-bonus`,
                date: recordDate,
                description: 'Excess Bonus',
                amount: bonusAmount,
                isBonus: true,
                isDeduction: false,
            },
        ];
    }

    return [
        {
            id: String(record.id),
            date: recordDate,
            description,
            amount: totalAmount,
            isBonus: !isDeduction && description.toLowerCase().includes('bonus'),
            isDeduction,
        },
    ];
};

export default function SalaryHistoryCard({
                                              period,
                                              filterEmployee,
                                              setFilterEmployee,
                                              employees,
                                              periodTotal,
                                              customStartDate,
                                              setCustomStartDate,
                                              customEndDate,
                                              setCustomEndDate,
                                              handleApplyCustomDate,
                                              isSalaryLoading,
                                              isDemo = false,
                                              groupedRecords,
                                              handleSetPeriod,
                                              getPrevPeriod,
                                              getNextPeriod,
                                              isCustomRangeActive,
                                          }) {
    const [isExporting, setIsExporting] = useState(false);
    const [exportingEmployee, setExportingEmployee] = useState(null);
    const [expandedEmployees, setExpandedEmployees] = useState(() => new Set());

    const toggleEmployee = (empName) => {
        setExpandedEmployees((prev) => {
            const next = new Set(prev);
            next.has(empName) ? next.delete(empName) : next.add(empName);
            return next;
        });
    };

    const handleDownloadEmployeePayslip = async (e, empName, records) => {
        e?.stopPropagation?.();
        setExportingEmployee(empName);
        try {
            const { default: jsPDF } = await import('jspdf');
            const { default: autoTable } = await import('jspdf-autotable');

            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            doc.setFillColor(141, 182, 0);
            doc.rect(0, 0, 210, 6, 'F');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(14);
            doc.setTextColor(15, 23, 42);
            doc.text('SEASIDE PURIFIED WATER REFILLING STATION', 14, 17);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.setTextColor(100, 116, 139);
            doc.text('EMPLOYEE PAY SLIP', 14, 23);

            doc.setFontSize(8.5);
            doc.setTextColor(30, 41, 59);
            doc.setFont('helvetica', 'bold');
            doc.text(`Employee: ${empName}`, 14, 31);
            doc.setFont('helvetica', 'normal');
            doc.text(`Payroll Period: ${period?.start || 'N/A'} to ${period?.end || 'N/A'}`, 14, 36);

            const generatedAt = new Date().toLocaleString('en-US', {
                timeZone: TIME_ZONE,
                month: 'short',
                day: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            });
            doc.text(`Issued: ${generatedAt} (PHT)`, 125, 31);

            let empNetTotal = 0;
            let empBonusTotal = 0;
            let empDeductionTotal = 0;

            const splitItems = (records || []).flatMap(splitSalaryRecord);

            const tableRows = splitItems.map((item) => {
                const dateStr = formatManilaDateTime(item.date, 'EEE, MMM d, yyyy h:mm a');
                const numAmt = toNum(item.amount);
                empNetTotal += numAmt;
                if (item.isBonus) empBonusTotal += numAmt;
                if (numAmt < 0 || item.isDeduction) empDeductionTotal += Math.abs(numAmt);

                return [dateStr, item.description, formatPhpPdf(numAmt)];
            });

            const empBaseTotal = Math.max(0, empNetTotal + empDeductionTotal - empBonusTotal);

            doc.setFont('helvetica', 'bold');
            doc.setTextColor(22, 101, 52);
            doc.text(`Net Pay Slip: ${formatPhpPdf(empNetTotal)}`, 125, 36);

            doc.setDrawColor(226, 232, 240);
            doc.line(14, 40, 196, 40);

            autoTable(doc, {
                startY: 45,
                head: [['Date & Time', 'Description', 'Amount']],
                body: tableRows.length > 0
                    ? tableRows
                    : [['—', 'No salary records for this period', formatPhpPdf(0)]],
                foot: [
                    ['', 'Net Pay Slip Total', formatPhpPdf(empNetTotal)],
                ],
                theme: 'grid',
                margin: { left: 14, right: 14 },
                headStyles: {
                    fillColor: [30, 41, 59],
                    textColor: [255, 255, 255],
                    fontStyle: 'bold',
                    fontSize: 8,
                },
                bodyStyles: {
                    fontSize: 8,
                    textColor: [51, 65, 85],
                },
                footStyles: {
                    fillColor: [241, 245, 249],
                    textColor: [15, 23, 42],
                    fontStyle: 'bold',
                    fontSize: 8.5,
                },
                columnStyles: {
                    0: { cellWidth: 50 },
                    1: { cellWidth: 'auto' },
                    2: { cellWidth: 36, halign: 'right', fontStyle: 'bold' },
                },
            });

            const summaryY = (doc.lastAutoTable?.finalY || 60) + 8;

            autoTable(doc, {
                startY: summaryY,
                head: [['PAY SLIP SUMMARY', 'AMOUNT']],
                body: [
                    ['Base Salary', formatPhpPdf(empBaseTotal)],
                    ['Excess Gallon Bonuses', formatPhpPdf(empBonusTotal)],
                    ['Deductions / Bale', `-${formatPhpPdf(empDeductionTotal).replace(/^-/, '')}`],
                    ['Net Take-Home Pay', formatPhpPdf(empNetTotal)],
                ],
                theme: 'plain',
                margin: { left: 85, right: 14 },
                headStyles: {
                    fillColor: [141, 182, 0],
                    textColor: [255, 255, 255],
                    fontStyle: 'bold',
                    fontSize: 8,
                },
                bodyStyles: {
                    fontSize: 8,
                    textColor: [30, 41, 59],
                },
                columnStyles: {
                    0: { fontStyle: 'bold' },
                    1: { halign: 'right', fontStyle: 'bold' },
                },
            });

            doc.setFontSize(7.5);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(148, 163, 184);
            doc.text(
                'Employee Pay Slip • Seaside WRS POS & Salary Management System',
                14,
                doc.internal.pageSize.height - 8
            );

            const safeEmployee = (empName || 'Employee').replace(/[^a-zA-Z0-9_-]/g, '_');
            doc.save(`Pay_Slip_${safeEmployee}_${period?.start || 'period'}_to_${period?.end || 'end'}.pdf`);
        } catch (err) {
            console.error('Pay slip PDF export failed:', err);
            alert('Failed to generate pay slip PDF. Make sure "jspdf" and "jspdf-autotable" are installed.');
        } finally {
            setExportingEmployee(null);
        }
    };

    const handleDownloadPDF = async () => {
        setIsExporting(true);
        try {
            const { default: jsPDF } = await import('jspdf');
            const { default: autoTable } = await import('jspdf-autotable');

            const doc = new jsPDF({
                orientation: 'portrait',
                unit: 'mm',
                format: 'a4',
            });

            doc.setFillColor(141, 182, 0);
            doc.rect(0, 0, 210, 6, 'F');

            doc.setFont('helvetica', 'bold');
            doc.setFontSize(15);
            doc.setTextColor(15, 23, 42);
            doc.text('SEASIDE PURIFIED WATER REFILLING STATION', 14, 17);

            doc.setFont('helvetica', 'normal');
            doc.setFontSize(9.5);
            doc.setTextColor(100, 116, 139);
            doc.text('Salary History (Payouts, Deductions & Bonus Breakdown)', 14, 23);

            doc.setFontSize(8);
            doc.setTextColor(51, 65, 85);
            doc.text(`Payroll Period: ${period.start} to ${period.end}`, 14, 30);
            doc.text(
                `Staff Filter: ${filterEmployee === 'all' ? 'All Employees' : filterEmployee}`,
                14,
                35
            );

            const generatedAt = new Date().toLocaleString('en-US', {
                timeZone: TIME_ZONE,
                month: 'short',
                day: '2-digit',
                year: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                hour12: true,
            });
            doc.text(`Generated: ${generatedAt} (PHT)`, 128, 30);

            const grandTotal = toNum(periodTotal);
            doc.setFont('helvetica', 'bold');
            doc.setTextColor(22, 101, 52);
            doc.text(
                `Net Period Total: ${formatPhpPdf(grandTotal)}`,
                128,
                35
            );

            doc.setDrawColor(226, 232, 240);
            doc.line(14, 39, 196, 39);

            let currentY = 44;
            let grandTotalBonus = 0;
            let grandTotalDeductions = 0;
            const entries = Object.entries(groupedRecords || {});

            if (entries.length === 0) {
                doc.setFont('helvetica', 'italic');
                doc.setFontSize(10);
                doc.setTextColor(148, 163, 184);
                doc.text('No salary records found for this period.', 14, currentY + 10);
            } else {
                entries.forEach(([empName, records]) => {
                    if (currentY > doc.internal.pageSize.height - 45) {
                        doc.addPage();
                        currentY = 20;
                    }

                    let empNetTotal = 0;
                    let empBonusTotal = 0;
                    let empDeductionTotal = 0;

                    const splitItems = records.flatMap(splitSalaryRecord);

                    const tableRows = splitItems.map((item) => {
                        const dateStr = formatManilaDateTime(
                            item.date,
                            'EEE, MMM d, yyyy h:mm a'
                        );
                        const numAmt = toNum(item.amount);
                        empNetTotal += numAmt;
                        if (item.isBonus) empBonusTotal += numAmt;
                        if (numAmt < 0) empDeductionTotal += Math.abs(numAmt);

                        return [dateStr, item.description, formatPhpPdf(numAmt)];
                    });

                    grandTotalBonus += empBonusTotal;
                    grandTotalDeductions += empDeductionTotal;

                    doc.setFillColor(248, 250, 252);
                    doc.setDrawColor(226, 232, 240);
                    doc.roundedRect(14, currentY, 182, 7.5, 2, 2, 'FD');

                    doc.setFont('helvetica', 'bold');
                    doc.setFontSize(9);
                    doc.setTextColor(15, 23, 42);
                    doc.text(`Employee: ${empName}`, 18, currentY + 5);

                    doc.setFontSize(8);
                    doc.setTextColor(100, 116, 139);
                    doc.text(
                        `Subtotal: ${formatPhpPdf(empNetTotal)}`,
                        192,
                        currentY + 5,
                        { align: 'right' }
                    );

                    currentY += 9;

                    autoTable(doc, {
                        startY: currentY,
                        head: [['Date & Time', 'Description', 'Amount']],
                        body: tableRows,
                        foot: [
                            [
                                '',
                                `Total for ${empName}`,
                                formatPhpPdf(empNetTotal),
                            ],
                        ],
                        theme: 'grid',
                        margin: { left: 14, right: 14 },
                        headStyles: {
                            fillColor: [30, 41, 59],
                            textColor: [255, 255, 255],
                            fontStyle: 'bold',
                            fontSize: 8,
                        },
                        bodyStyles: {
                            fontSize: 8,
                            textColor: [51, 65, 85],
                        },
                        footStyles: {
                            fillColor: [241, 245, 249],
                            textColor: [15, 23, 42],
                            fontStyle: 'bold',
                            fontSize: 8,
                        },
                        columnStyles: {
                            0: { cellWidth: 50 },
                            1: { cellWidth: 'auto' },
                            2: { cellWidth: 35, halign: 'right', fontStyle: 'bold' },
                        },
                    });

                    currentY = doc.lastAutoTable.finalY + 8;
                });

                if (currentY > doc.internal.pageSize.height - 35) {
                    doc.addPage();
                    currentY = 20;
                }

                const grossBeforeDeductions = grandTotal + grandTotalDeductions - grandTotalBonus;

                autoTable(doc, {
                    startY: currentY,
                    head: [['PERIOD EXECUTIVE RECAP', 'AMOUNT']],
                    body: [
                        ['Total Base Salary', formatPhpPdf(grossBeforeDeductions)],
                        ['Total Excess Gallon Bonuses', formatPhpPdf(grandTotalBonus)],
                        ['Total Debt Deductions', `-${formatPhpPdf(grandTotalDeductions).replace(/^-/, '')}`],
                        ['Net Period Total', formatPhpPdf(grandTotal)],
                    ],
                    theme: 'plain',
                    margin: { left: 80, right: 14 },
                    headStyles: {
                        fillColor: [141, 182, 0],
                        textColor: [255, 255, 255],
                        fontStyle: 'bold',
                        fontSize: 8,
                    },
                    bodyStyles: {
                        fontSize: 8,
                        textColor: [30, 41, 59],
                    },
                    columnStyles: {
                        0: { fontStyle: 'bold' },
                        1: { halign: 'right', fontStyle: 'bold' },
                    },
                });
            }

            const pageCount = doc.internal.getNumberOfPages();
            for (let i = 1; i <= pageCount; i++) {
                doc.setPage(i);
                doc.setFontSize(7.5);
                doc.setFont('helvetica', 'normal');
                doc.setTextColor(148, 163, 184);

                doc.text(
                    'Confidential • Seaside WRS POS & Salary Management System',
                    14,
                    doc.internal.pageSize.height - 8
                );
                doc.text(
                    `Page ${i} of ${pageCount}`,
                    doc.internal.pageSize.width - 24,
                    doc.internal.pageSize.height - 8
                );
            }

            const safeEmployee = (filterEmployee || 'All').replace(/[^a-zA-Z0-9_-]/g, '_');
            doc.save(`Salary_History_${period.start}_to_${period.end}_${safeEmployee}.pdf`);
        } catch (err) {
            console.error('PDF export failed:', err);
            alert('Failed to generate PDF. Make sure "jspdf" and "jspdf-autotable" are installed.');
        } finally {
            setIsExporting(false);
        }
    };

    return (
        <Card className="rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs bg-white dark:bg-slate-900 overflow-hidden">
            <CardHeader className="border-b border-gray-100 dark:border-slate-800 p-3.5 sm:p-5 space-y-3.5 sm:space-y-4">
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3">
                    <div className="flex-1 min-w-0">
                        <h3 className="font-bold text-base sm:text-lg text-slate-900 dark:text-white leading-snug">
                            Salary History (Payouts &amp; Deductions)
                        </h3>
                        <p className="text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 mt-0.5 uppercase tracking-wider font-semibold">
                            Period: {formatManilaDateTime(period?.start, 'EEE, MMM d')} —{' '}
                            {formatManilaDateTime(period?.end, 'EEE, MMM d, yyyy')}
                        </p>
                    </div>

                    <div className="flex flex-col sm:flex-row md:items-center justify-between md:justify-end gap-2.5 sm:gap-3 w-full md:w-auto">
                        <div className="w-full sm:w-44">
                            <Select
                                value={filterEmployee}
                                onChange={(e) => setFilterEmployee(e.target.value)}
                                className="w-full h-9 text-xs rounded-xl bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100"
                            >
                                <option value="all">All Employees</option>
                                {(employees || []).map((emp) => (
                                    <option key={emp.id} value={emp.name}>
                                        {emp.name}
                                    </option>
                                ))}
                            </Select>
                        </div>

                        <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto pt-1.5 sm:pt-0 border-t sm:border-t-0 border-slate-100 dark:border-slate-800">
                            <div className="text-left sm:text-right">
                                <p className="text-[10px] text-slate-400 dark:text-slate-400 uppercase tracking-wider font-semibold">
                                    Period Total
                                </p>
                                <p className="text-base sm:text-lg font-black text-rose-600 dark:text-rose-400 font-mono">
                                    {formatPeso(periodTotal)}
                                </p>
                            </div>

                            <Button
                                type="button"
                                variant="outline"
                                onClick={handleDownloadPDF}
                                disabled={
                                    isExporting ||
                                    isSalaryLoading ||
                                    Object.keys(groupedRecords || {}).length === 0
                                }
                                className="h-9 px-3 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs active:scale-95 shrink-0 cursor-pointer"
                                title="Download All Salary History as PDF"
                            >
                                {isExporting ? (
                                    <>
                                        <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                                        <span>Exporting...</span>
                                    </>
                                ) : (
                                    <>
                                        <FileDown className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                                        <span>All PDF</span>
                                    </>
                                )}
                            </Button>
                        </div>
                    </div>
                </div>

                <div className="p-3 bg-slate-50 dark:bg-slate-800/70 rounded-xl border border-slate-200/70 dark:border-slate-700/80 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700 dark:text-slate-200">
                        <Calendar className="w-4 h-4 text-[#8DB600] dark:text-lime-400 shrink-0" />
                        <span>Custom Date Range</span>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="sm:col-span-5">
                            <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">
                                Start Date
                            </span>
                            <Input
                                type="date"
                                value={customStartDate}
                                onChange={(e) => setCustomStartDate(e.target.value)}
                                className="h-9 w-full text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg dark:[color-scheme:dark]"
                            />
                        </div>
                        <div className="sm:col-span-5">
                            <span className="text-[10px] uppercase font-bold text-slate-500 dark:text-slate-400 block mb-1">
                                End Date
                            </span>
                            <Input
                                type="date"
                                value={customEndDate}
                                onChange={(e) => setCustomEndDate(e.target.value)}
                                className="h-9 w-full text-xs bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 rounded-lg dark:[color-scheme:dark]"
                            />
                        </div>
                        <div className="sm:col-span-2">
                            <Button
                                type="button"
                                onClick={handleApplyCustomDate}
                                className="h-9 w-full bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold rounded-lg shadow-2xs active:scale-95 cursor-pointer"
                            >
                                Apply
                            </Button>
                        </div>
                    </div>
                </div>
            </CardHeader>

            <CardContent className="p-0">
                {isSalaryLoading && !isDemo ? (
                    <div className="py-8 flex justify-center">
                        <InlineWaterLoader
                            text="Loading salary records..."
                            variant="neon-ring"
                            className="py-2 min-h-0"
                        />
                    </div>
                ) : Object.keys(groupedRecords || {}).length === 0 ? (
                    <p className="text-center py-8 text-xs text-slate-500 dark:text-slate-400">
                        No records found for this period.
                    </p>
                ) : (
                    Object.entries(groupedRecords).map(([employeeName, records]) => {
                        const employeeTotal = (records || []).reduce(
                            (sum, record) => sum + toNum(record?.amount),
                            0
                        );
                        const splitItems = (records || []).flatMap(splitSalaryRecord);
                        const isExpanded =
                            filterEmployee !== 'all' || expandedEmployees.has(employeeName);
                        const isSlipExporting = exportingEmployee === employeeName;

                        return (
                            <div
                                key={employeeName}
                                className="border-b last:border-b-0 border-slate-100 dark:border-slate-800"
                            >
                                <div
                                    onClick={() => toggleEmployee(employeeName)}
                                    className="bg-slate-50/90 dark:bg-slate-800/80 p-3 sm:p-3.5 flex justify-between items-center gap-2 border-b border-slate-100 dark:border-slate-800 cursor-pointer select-none transition-colors hover:bg-slate-100 dark:hover:bg-slate-800"
                                >
                                    <div className="flex items-center gap-2.5 min-w-0">
                                        <div className="w-7 h-7 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 font-black text-xs flex items-center justify-center shrink-0">
                                            {employeeName.charAt(0)}
                                        </div>
                                        <div className="min-w-0">
                                            <h4 className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
                                                {employeeName}
                                            </h4>
                                            <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium md:hidden block">
                                                {splitItems.length} item
                                                {splitItems.length === 1 ? '' : 's'}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                                        <div className="text-right">
                                            <p className="text-[9px] sm:text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                                                Subtotal
                                            </p>
                                            <p className="font-bold text-rose-600 dark:text-rose-400 text-xs sm:text-sm font-mono">
                                                {formatPeso(employeeTotal)}
                                            </p>
                                        </div>

                                        <Button
                                            type="button"
                                            variant="outline"
                                            onClick={(e) => handleDownloadEmployeePayslip(e, employeeName, records)}
                                            disabled={isSlipExporting || isExporting}
                                            className="h-8 px-2.5 rounded-xl border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-100 hover:text-emerald-700 dark:hover:text-emerald-300 hover:border-emerald-300 dark:hover:border-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/40 text-[11px] font-bold flex items-center gap-1 transition-all shadow-2xs active:scale-95 shrink-0 cursor-pointer"
                                            title={`Download Pay Slip PDF for ${employeeName}`}
                                        >
                                            {isSlipExporting ? (
                                                <>
                                                    <Loader2 className="w-3.5 h-3.5 animate-spin text-emerald-600 dark:text-emerald-400" />
                                                    <span className="hidden sm:inline">Slip...</span>
                                                </>
                                            ) : (
                                                <>
                                                    <FileDown className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                                    <span className="hidden xs:inline sm:inline">Pay Slip</span>
                                                </>
                                            )}
                                        </Button>

                                        <div className="md:hidden p-1 rounded-lg bg-slate-200/70 dark:bg-slate-700 text-slate-600 dark:text-slate-200">
                                            {isExpanded ? (
                                                <ChevronUp className="w-3.5 h-3.5" />
                                            ) : (
                                                <ChevronDown className="w-3.5 h-3.5" />
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="hidden md:block">
                                    <Table>
                                        <TableHeader>
                                            <TableRow>
                                                <TableHead className="w-56 text-[11px]">Date</TableHead>
                                                <TableHead className="text-[11px]">Description</TableHead>
                                                <TableHead className="text-right w-40 text-[11px]">
                                                    Amount
                                                </TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {splitItems.map((item) => {
                                                const numAmt = toNum(item.amount);
                                                const isNegative = numAmt < 0 || item.isDeduction;

                                                return (
                                                    <TableRow
                                                        key={item.id}
                                                        className={
                                                            isNegative
                                                                ? 'bg-rose-50/45 dark:bg-rose-950/25'
                                                                : item.isBonus
                                                                    ? 'bg-amber-50/40 dark:bg-amber-950/20'
                                                                    : ''
                                                        }
                                                    >
                                                        <TableCell className="text-xs text-slate-600 dark:text-slate-300">
                                                            {formatManilaDateTime(
                                                                item.date,
                                                                'EEE, MMM d, yyyy h:mm a'
                                                            )}
                                                        </TableCell>
                                                        <TableCell className="text-xs font-medium text-slate-800 dark:text-slate-100">
                                                            {isNegative ? (
                                                                <span className="text-rose-700 dark:text-rose-300 font-bold flex items-center gap-1.5">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
                                                                    {item.description}
                                                                </span>
                                                            ) : item.isBonus ? (
                                                                <span className="text-amber-800 dark:text-amber-300 font-bold flex items-center gap-1.5">
                                                                    <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />
                                                                    {item.description}
                                                                </span>
                                                            ) : (
                                                                item.description
                                                            )}
                                                        </TableCell>
                                                        <TableCell
                                                            className={`text-right font-bold text-xs font-mono ${
                                                                isNegative
                                                                    ? 'text-rose-600 dark:text-rose-400'
                                                                    : item.isBonus
                                                                        ? 'text-amber-700 dark:text-amber-300'
                                                                        : 'text-slate-900 dark:text-slate-100'
                                                            }`}
                                                        >
                                                            {formatPeso(numAmt)}
                                                        </TableCell>
                                                    </TableRow>
                                                );
                                            })}
                                        </TableBody>
                                    </Table>
                                </div>

                                <div
                                    className={`block md:hidden ${
                                        isExpanded ? 'p-2.5 sm:p-3 space-y-2 bg-slate-950/5 dark:bg-slate-950/40' : 'hidden'
                                    }`}
                                >
                                    {splitItems.map((item) => {
                                        const numAmt = toNum(item.amount);
                                        const isNegative = numAmt < 0 || item.isDeduction;

                                        return (
                                            <div
                                                key={item.id}
                                                className={`p-3 rounded-xl border transition-all ${
                                                    isNegative
                                                        ? 'bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800/80'
                                                        : item.isBonus
                                                            ? 'bg-amber-50 dark:bg-amber-950/35 border-amber-200 dark:border-amber-800/80'
                                                            : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700/90 shadow-2xs'
                                                }`}
                                            >
                                                <div className="flex justify-between items-start gap-2.5">
                                                    <span
                                                        className={`text-xs flex-1 min-w-0 leading-snug ${
                                                            isNegative
                                                                ? 'text-rose-800 dark:text-rose-200 font-bold'
                                                                : item.isBonus
                                                                    ? 'text-amber-900 dark:text-amber-200 font-bold'
                                                                    : 'text-slate-900 dark:text-slate-100 font-semibold'
                                                        }`}
                                                    >
                                                        {item.description}
                                                    </span>
                                                    <span
                                                        className={`font-bold text-xs sm:text-sm shrink-0 font-mono ${
                                                            isNegative
                                                                ? 'text-rose-600 dark:text-rose-300'
                                                                : item.isBonus
                                                                    ? 'text-amber-700 dark:text-amber-300'
                                                                    : 'text-slate-900 dark:text-slate-100'
                                                        }`}
                                                    >
                                                        {formatPeso(numAmt)}
                                                    </span>
                                                </div>
                                                <p className="text-[10px] text-slate-500 dark:text-slate-400 mt-1.5 text-right font-mono">
                                                    {formatManilaDateTime(
                                                        item.date,
                                                        'EEE, MMM d • h:mm a'
                                                    )}
                                                </p>
                                            </div>
                                        );
                                    })}
                                </div>
                            </div>
                        );
                    })
                )}
            </CardContent>

            <div className="flex items-center justify-between p-3 sm:p-4 bg-slate-50 dark:bg-slate-800/70 rounded-b-xl border-t border-slate-100 dark:border-slate-800 gap-2">
                <Button
                    type="button"
                    onClick={() => handleSetPeriod(getPrevPeriod(period.start))}
                    disabled={isCustomRangeActive}
                    variant="outline"
                    className="flex items-center gap-1 text-xs font-bold disabled:opacity-50 h-8 sm:h-9 px-2.5 sm:px-3 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-100 cursor-pointer shrink-0"
                >
                    <ChevronLeft className="w-4 h-4" />{' '}
                    <span className="hidden sm:inline">Prev 15-Day</span>
                    <span className="sm:hidden">Prev</span>
                </Button>
                <span className="text-[10px] sm:text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider text-center truncate">
                    {isCustomRangeActive
                        ? 'Custom Range'
                        : `${formatManilaDateTime(period?.start, 'MMM d')} - ${formatManilaDateTime(
                            period?.end,
                            'MMM d'
                        )}`}
                </span>
                <Button
                    type="button"
                    onClick={() => handleSetPeriod(getNextPeriod(period.start))}
                    disabled={isCustomRangeActive}
                    variant="outline"
                    className="flex items-center gap-1 text-xs font-bold disabled:opacity-50 h-8 sm:h-9 px-2.5 sm:px-3 bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-100 cursor-pointer shrink-0"
                >
                    <span className="hidden sm:inline">Next 15-Day</span>
                    <span className="sm:hidden">Next</span>{' '}
                    <ChevronRight className="w-4 h-4" />
                </Button>
            </div>
        </Card>
    );
}