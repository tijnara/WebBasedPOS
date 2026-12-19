// src/utils/exportSalaryPdf.js
import { formatInTimeZone, toDate } from 'date-fns-tz';

const TIME_ZONE = 'Asia/Manila';

const formatManilaTimestamp = (rawDate) => {
    if (!rawDate) return 'N/A';
    try {
        const parsed = rawDate instanceof Date ? rawDate : toDate(rawDate, { timeZone: TIME_ZONE });
        if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime())) return 'N/A';
        return formatInTimeZone(parsed, TIME_ZONE, 'MMM dd, yyyy h:mm a');
    } catch {
        return 'N/A';
    }
};

export const exportSalaryHistoryPDF = async ({
                                                 period = { start: 'Start', end: 'End' },
                                                 filterEmployee = 'all',
                                                 records = [],
                                                 periodTotal = 0
                                             }) => {
    if (typeof window === 'undefined') return;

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
    doc.text('SEASIDE PURIFIED WATER REFILLING STATION', 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Salary History (Gross Payouts Report)', 14, 24);

    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`Payroll Period: ${period?.start || 'Start'} to ${period?.end || 'End'}`, 14, 32);
    doc.text(`Staff Filter: ${filterEmployee === 'all' ? 'All Employees' : filterEmployee}`, 14, 37);

    const generatedAt = formatManilaTimestamp(new Date());
    doc.text(`Generated: ${generatedAt} (PHT)`, 125, 32);

    const computedTotal = records.reduce((sum, r) => sum + Number(r.amount || 0), 0);
    const reconciledTotal = Number.isFinite(Number(periodTotal)) ? Number(periodTotal) : computedTotal;

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(22, 101, 52);
    const formattedGrandTotal = `PHP ${reconciledTotal.toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    })}`;
    doc.text(`Total Gross Payout: ${formattedGrandTotal}`, 125, 37);

    doc.setDrawColor(226, 232, 240);
    doc.line(14, 41, 196, 41);

    const tableRows = records.length > 0
        ? records.map((r) => {
            const dateStr = formatManilaTimestamp(r.date || r.expense_date);
            const numAmt = Number(r.amount || 0);
            const formattedAmt = `${numAmt < 0 ? '-' : ''}PHP ${Math.abs(numAmt).toLocaleString('en-PH', {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2
            })}`;

            return [
                dateStr,
                r.employee_name || 'N/A',
                r.description || 'Salary Payout',
                formattedAmt
            ];
        })
        : [['No records found for this period', '', '', 'PHP 0.00']];

    autoTable(doc, {
        startY: 45,
        head: [['Date & Time', 'Employee', 'Description / Breakdown', 'Gross Amount']],
        body: tableRows,
        foot: [['', '', 'Total Payouts', formattedGrandTotal]],
        theme: 'striped',
        headStyles: {
            fillColor: [30, 41, 59],
            textColor: [255, 255, 255],
            fontStyle: 'bold',
            fontSize: 8.5,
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
            0: { cellWidth: 40 },
            1: { cellWidth: 38 },
            2: { cellWidth: 'auto' },
            3: { cellWidth: 36, halign: 'right', fontStyle: 'bold' },
        },
        didDrawPage: (data) => {
            const pageCount = doc.internal.getNumberOfPages();
            doc.setFontSize(8);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(148, 163, 184);

            doc.text(
                'Confidential • Seaside WRS POS & Management System',
                14,
                doc.internal.pageSize.height - 8
            );
            doc.text(
                `Page ${data.pageNumber} of ${pageCount}`,
                doc.internal.pageSize.width - 28,
                doc.internal.pageSize.height - 8
            );
        }
    });

    const safeEmployee = String(filterEmployee || 'All').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`Salary_History_${period?.start || 'start'}_to_${period?.end || 'end'}_${safeEmployee}.pdf`);
};