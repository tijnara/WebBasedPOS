// src/lib/demoRestRouter.js
import { DEMO_STORE_ID } from '../constants/demoSandboxConfig';
import { buildSyntheticTables } from './demoFixtures';

const RESERVED_QUERY_PARAMS = new Set([
    'select',
    'order',
    'limit',
    'offset',
    'on_conflict',
    'columns',
    'apikey',
]);

export function matchesPostgrestCondition(cellValue, rawExpr) {
    const expr = String(rawExpr || '');

    if (expr === 'is.null') return cellValue === null || cellValue === undefined;
    if (expr === 'not.is.null') return cellValue !== null && cellValue !== undefined;
    if (expr === 'is.true' || expr === 'eq.true') return Boolean(cellValue) === true;
    if (expr === 'is.false' || expr === 'eq.false') return Boolean(cellValue) === false;

    if (expr.startsWith('eq.')) {
        const target = expr.slice(3);
        if (cellValue === null || cellValue === undefined) return false;
        return String(cellValue) === target;
    }

    if (expr.startsWith('neq.')) {
        const target = expr.slice(4);
        return String(cellValue ?? '') !== target;
    }

    if (expr.startsWith('ilike.') || expr.startsWith('like.')) {
        const isIlike = expr.startsWith('ilike.');
        const pattern = expr.slice(isIlike ? 6 : 5);
        const escaped = pattern
            .replace(/[.+?^${}()|[\]\\]/g, '\\$&')
            .replace(/[%*]/g, '.*');
        const regex = new RegExp(`^${escaped}$`, isIlike ? 'i' : '');
        return regex.test(String(cellValue ?? ''));
    }

    if (expr.startsWith('in.(') && expr.endsWith(')')) {
        const inner = expr.slice(4, -1);
        const items = inner
            .split(',')
            .map((s) => s.trim().replace(/^["']|["']$/g, ''));
        return items.includes(String(cellValue ?? ''));
    }

    const cmpMatch = expr.match(/^(gte|gt|lte|lt)\.(.+)$/);
    if (cmpMatch) {
        const [, op, rawTarget] = cmpMatch;
        if (cellValue === null || cellValue === undefined) return false;

        const numA = Number(cellValue);
        const numB = Number(rawTarget);
        let a = numA;
        let b = numB;

        if (Number.isNaN(numA) || Number.isNaN(numB)) {
            const dateA = Date.parse(String(cellValue));
            const dateB = Date.parse(String(rawTarget));
            if (!Number.isNaN(dateA) && !Number.isNaN(dateB)) {
                a = dateA;
                b = dateB;
            } else {
                a = String(cellValue);
                b = String(rawTarget);
            }
        }

        if (op === 'gte') return a >= b;
        if (op === 'gt') return a > b;
        if (op === 'lte') return a <= b;
        if (op === 'lt') return a < b;
    }

    return true;
}

export function createSandboxRestResponse(urlObj, method, reqHeaders, notifyDemoBlocked) {
    const subPath = urlObj.pathname.replace(/^\/rest\/v1\/?/, '');
    if (!subPath) {
        return new Response(null, { status: 200 });
    }

    if (subPath.startsWith('rpc/')) {
        notifyDemoBlocked('Database procedures and transactions are disabled in Demo Mode.');
        return new Response(
            JSON.stringify({
                code: 'DEMO_READ_ONLY',
                details: null,
                hint: null,
                message: 'Demo Mode is read-only. No processes or transactions are recorded.',
            }),
            {
                status: 403,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
            }
        );
    }

    const tableName = decodeURIComponent(subPath.split('/')[0]).toLowerCase();

    if (method !== 'GET' && method !== 'HEAD') {
        if (tableName === 'activity_logs') {
            return new Response(JSON.stringify([]), {
                status: 200,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
            });
        }

        notifyDemoBlocked();
        return new Response(
            JSON.stringify({
                code: 'DEMO_READ_ONLY',
                details: null,
                hint: null,
                message: 'Demo Mode is read-only. No transactions or changes are recorded.',
            }),
            {
                status: 403,
                headers: { 'Content-Type': 'application/json; charset=utf-8' },
            }
        );
    }

    const tables = buildSyntheticTables();
    let rows = Array.isArray(tables[tableName]) ? [...tables[tableName]] : [];

    for (const [key, value] of urlObj.searchParams.entries()) {
        if (RESERVED_QUERY_PARAMS.has(key)) continue;
        if (key === 'store_id') continue;

        if (tableName === 'stores' && key === 'id') {
            if (value === 'eq.1' || value === `eq.${DEMO_STORE_ID}`) continue;
        }

        if (key === 'or') {
            const inner = value.replace(/^\(|\)$/g, '');
            const clauses = inner.split(',');
            rows = rows.filter((row) =>
                clauses.some((clause) => {
                    const dotIdx = clause.indexOf('.');
                    if (dotIdx <= 0) return true;
                    const col = clause.slice(0, dotIdx);
                    const expr = clause.slice(dotIdx + 1);
                    return matchesPostgrestCondition(row[col], expr);
                })
            );
            continue;
        }

        rows = rows.filter((row) => matchesPostgrestCondition(row[key], value));
    }

    const orderParam = urlObj.searchParams.get('order');
    if (orderParam) {
        const firstOrder = orderParam.split(',')[0];
        const [col, dirRaw] = firstOrder.split('.');
        const desc = String(dirRaw || '').toLowerCase() === 'desc';
        if (col) {
            rows.sort((a, b) => {
                const va = a?.[col];
                const vb = b?.[col];
                if (va === vb) return 0;
                if (va === null || va === undefined) return 1;
                if (vb === null || vb === undefined) return -1;
                return (va > vb ? 1 : -1) * (desc ? -1 : 1);
            });
        }
    }

    const totalCount = rows.length;

    let rangeStart = Number(urlObj.searchParams.get('offset') || 0);
    let rangeEnd = rows.length;

    const rangeHeader = reqHeaders.get('range') || reqHeaders.get('Range');
    if (rangeHeader) {
        const m = rangeHeader.match(/(\d+)-(\d+)/);
        if (m) {
            rangeStart = Number(m[1]);
            rangeEnd = Number(m[2]) + 1;
        }
    }

    const limitParam = urlObj.searchParams.get('limit');
    if (limitParam !== null && !Number.isNaN(Number(limitParam))) {
        rangeEnd = Math.min(rangeEnd, rangeStart + Number(limitParam));
    }

    const sliced = rows.slice(rangeStart, rangeEnd);
    const accept = (reqHeaders.get('accept') || '').toLowerCase();
    const wantsSingleObject = accept.includes('application/vnd.pgrst.object+json');

    const contentRange =
        sliced.length > 0
            ? `${rangeStart}-${rangeStart + sliced.length - 1}/${totalCount}`
            : `*/${totalCount}`;

    const responseHeaders = {
        'Content-Type': 'application/json; charset=utf-8',
        'Content-Range': contentRange,
    };

    if (method === 'HEAD') {
        return new Response(null, { status: 200, headers: responseHeaders });
    }

    if (wantsSingleObject) {
        if (sliced.length === 0) {
            return new Response(
                JSON.stringify({
                    code: 'PGRST116',
                    details: 'The result contains 0 rows',
                    hint: null,
                    message: 'JSON object requested, multiple (or no) rows returned',
                }),
                { status: 406, headers: responseHeaders }
            );
        }
        return new Response(JSON.stringify(sliced[0]), {
            status: 200,
            headers: responseHeaders,
        });
    }

    return new Response(JSON.stringify(sliced), {
        status: 200,
        headers: responseHeaders,
    });
}