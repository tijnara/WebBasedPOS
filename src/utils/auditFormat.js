// src/utils/auditFormat.js
import currency from 'currency.js';

export const fmtPhp = (val) => {
    const num = Number(val);
    const safeNum = Number.isFinite(num) ? num : 0;
    return currency(safeNum, { symbol: '₱', precision: 2 }).format();
};

export function buildBeforeAfterDesc({
                                         prefix = '',
                                         beforeAmount,
                                         afterAmount,
                                         dateStr = '',
                                         reason = '',
                                     }) {
    const parts = [
        String(prefix || '').trim() || null,
        beforeAmount !== undefined ? `before: ${fmtPhp(beforeAmount)}` : null,
        afterAmount !== undefined ? `after: ${fmtPhp(afterAmount)}` : null,
        dateStr ? `date: ${String(dateStr).trim()}` : null,
        reason ? `reason: ${String(reason).trim()}` : null,
    ].filter(Boolean);

    return parts.join(' | ');
}

export function buildDebtPaymentAuditDesc({
                                              debtId,
                                              description = '',
                                              amount,
                                              dateStr = '',
                                              recordToExpense = false,
                                          }) {
    const label = String(description || '').trim() || `Account #${debtId}`;
    return buildBeforeAfterDesc({
        prefix: `Recorded payment for "${label}" (#${debtId})`,
        afterAmount: amount,
        dateStr,
        reason: recordToExpense ? 'also logged to Expenses' : 'debt deduction only',
    });
}