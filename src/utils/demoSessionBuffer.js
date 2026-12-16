// src/utils/demoSessionBuffer.js
const sessionSales = [];

export function pushDemoSessionSale(sale) {
    sessionSales.unshift(sale);
}

export function getDemoSessionSales() {
    return sessionSales;
}

export function clearDemoSessionSales() {
    sessionSales.length = 0;
}