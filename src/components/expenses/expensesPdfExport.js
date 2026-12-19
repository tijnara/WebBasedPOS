// src/components/expenses/expensesPdfExport.js
import { formatInTimeZone } from 'date-fns-tz';
import { normalizeManilaDate } from '../../utils/expenseHelpers';

const TIME_ZONE = 'Asia/Manila';

export const shouldCountToExpenses = (expense) => {
    if (!expense) return true;
    const raw = expense.count_to_expenses ?? expense.countToExpenses;
    return raw === undefined || raw === null ? true : Boolean(raw);
};

export const formatPhpPdf = (val) => {
    const num = Number(val) || 0;
    return `${num < 0 ? '-' : ''}PHP ${Math.abs(num).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
};

export async function generateExpensesPdf({
                                              expensesToExport,
                                              dateFrom,
                                              dateTo,
                                              filterCategory,
                                              filePrefix = 'Expenses',
                                          }) {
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
    doc.text('Expenses Report (Counted Expenses Only)', 14, 23);

    doc.setFontSize(8);
    doc.setTextColor(51, 65, 85);
    doc.text(`Period: ${dateFrom || 'Start'} to ${dateTo || 'End'}`, 14, 30);
    doc.text(
        `Category: ${filterCategory === 'All' ? 'All Categories' : filterCategory}`,
        14,
        35
    );

    const pdfTotal = (expensesToExport || []).reduce(
        (acc, exp) => acc + (Number(exp.amount) || 0),
        0
    );

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(185, 28, 28);
    doc.text(`Total Expenses: ${formatPhpPdf(pdfTotal)}`, 124, 30);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(51, 65, 85);
    doc.text(`Included Items: ${(expensesToExport || []).length}`, 124, 35);

    doc.setDrawColor(226, 232, 240);
    doc.line(14, 39, 196, 39);

    const rows = (expensesToExport || []).map((exp) => {
        const expDate = normalizeManilaDate(exp.expense_date);
        const dateLabel = expDate
            ? formatInTimeZone(expDate, TIME_ZONE, 'EEE, MMM d, yyyy')
            : '—';
        const descLabel = exp.employee_name
            ? `${exp.employee_name} - ${exp.description || ''}`
            : (exp.description || '—');
        return [
            dateLabel,
            exp.category || 'Uncategorized',
            descLabel,
            formatPhpPdf(exp.amount || 0),
        ];
    });

    autoTable(doc, {
        startY: 44,
        head: [['Date', 'Category', 'Description', 'Amount']],
        body:
            rows.length > 0
                ? rows
                : [['—', '—', 'No counted expenses selected for this PDF', formatPhpPdf(0)]],
        foot: [['', '', 'Total Expenses', formatPhpPdf(pdfTotal)]],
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
            0: { cellWidth: 36 },
            1: { cellWidth: 34 },
            2: { cellWidth: 'auto' },
            3: { cellWidth: 34, halign: 'right', fontStyle: 'bold' },
        },
        didDrawPage: (data) => {
            const pageCount = doc.internal.getNumberOfPages();
            doc.setFontSize(7.5);
            doc.setFont('helvetica', 'normal');
            doc.setTextColor(148, 163, 184);
            doc.text('Confidential • Seaside WRS Expenses Report', 14, doc.internal.pageSize.height - 8);
            doc.text(
                `Page ${data.pageNumber} of ${pageCount}`,
                doc.internal.pageSize.width - 24,
                doc.internal.pageSize.height - 8
            );
        },
    });

    const safePrefix = String(filePrefix || 'Expenses').replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(`${safePrefix}_${dateFrom || 'period'}_to_${dateTo || 'end'}.pdf`);
}