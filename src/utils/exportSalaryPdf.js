// src/utils/exportSalaryPdf.js

const DEFAULT_STORE_NAME = 'GoodLedger';
const DEFAULT_ACCENT_HEX = '#6abf45';
const DEFAULT_ACCENT_RGB = [106, 191, 69];

function parseHexToRgb(hex, fallback = DEFAULT_ACCENT_RGB) {
    const clean = String(hex || '').trim();
    if (!/^#[0-9A-Fa-f]{6}$/.test(clean)) return fallback;
    return [
        parseInt(clean.slice(1, 3), 16),
        parseInt(clean.slice(3, 5), 16),
        parseInt(clean.slice(5, 7), 16),
    ];
}

export const exportSalaryHistoryPDF = async ({
                                                 period,
                                                 filterEmployee = 'all',
                                                 records = [],
                                                 periodTotal = 0,
                                                 businessName = '',
                                                 brandColor = '',
                                             }) => {
    if (typeof window === 'undefined') return;

    const { default: jsPDF } = await import('jspdf');
    const { default: autoTable } = await import('jspdf-autotable');

    const storeTitle = String(businessName || '').trim() || DEFAULT_STORE_NAME;
    const storeUpper = storeTitle.toUpperCase();
    const [r, g, b] = parseHexToRgb(brandColor, DEFAULT_ACCENT_RGB);

    const doc = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4',
    });

    // Top Brand Accent Bar (Dynamic Store Accent Color, defaults to Apple Green #6abf45)
    doc.setFillColor(r, g, b);
    doc.rect(0, 0, 210, 6, 'F');

    // Header Title
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(15);
    doc.setTextColor(15, 23, 42);
    doc.text(storeUpper, 14, 18);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text('Salary History (Gross Payouts Report)', 14, 24);

    // Metadata Left Column
    doc.setFontSize(8.5);
    doc.setTextColor(51, 65, 85);
    doc.text(`Payroll Period: ${period.start} to ${period.end}`, 14, 32);
    doc.text(
        `Staff Filter: ${filterEmployee === 'all' ? 'All Employees' : filterEmployee}`,
        14,
        37
    );

    // Metadata Right Column
    const generatedAt = new Date().toLocaleString('en-US', {
        timeZone: 'Asia/Manila',
        month: 'short',
        day: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
    });
    doc.text(`Generated: ${generatedAt} (PHT)`, 125, 32);

    doc.setFont('helvetica', 'bold');
    doc.setTextColor(r, g, b);
    const formattedGrandTotal = `PHP ${Number(periodTotal || 0).toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;
    doc.text(`Total Gross Payout: ${formattedGrandTotal}`, 125, 37);

    // Horizontal Divider
    doc.setDrawColor(226, 232, 240);
    doc.line(14, 41, 196, 41);

    // Prepare Table Rows
    const tableRows =
        records.length > 0
            ? records.map((rItem) => {
                const dateStr = rItem.date
                    ? new Date(rItem.date).toLocaleString('en-US', {
                        timeZone: 'Asia/Manila',
                        month: 'short',
                        day: '2-digit',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit',
                        hour12: true,
                    })
                    : 'N/A';

                const numAmt = Number(rItem.amount || 0);
                const formattedAmt = `${numAmt < 0 ? '-' : ''}PHP ${Math.abs(
                    numAmt
                ).toLocaleString('en-PH', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                })}`;

                return [
                    dateStr,
                    rItem.employee_name || 'N/A',
                    rItem.description || 'Salary Payout',
                    formattedAmt,
                ];
            })
            : [['No records found for this period', '', '', 'PHP 0.00']];

    // Generate AutoTable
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
                `Confidential • ${storeTitle} POS & Management System`,
                14,
                doc.internal.pageSize.height - 8
            );
            doc.text(
                `Page ${data.pageNumber} of ${pageCount}`,
                doc.internal.pageSize.width - 28,
                doc.internal.pageSize.height - 8
            );
        },
    });

    const safeEmployee = (filterEmployee || 'All').replace(/[^a-zA-Z0-9_-]/g, '_');
    const safeStore = storeTitle.replace(/[^a-zA-Z0-9_-]/g, '_');
    doc.save(
        `Salary_History_${safeStore}_${period.start}_to_${period.end}_${safeEmployee}.pdf`
    );
};