// src/hooks/useDebounce.js
import { useState, useEffect } from 'react';
import { DEBOUNCE_DELAY_MS } from '../config/constants';

export function useDebounce(value, delay = DEBOUNCE_DELAY_MS) {
    const [debouncedValue, setDebouncedValue] = useState(value);
    const safeDelay =
        Number.isFinite(Number(delay)) && Number(delay) >= 0 ? Number(delay) : 300;

    useEffect(() => {
        const handler = setTimeout(() => {
            setDebouncedValue(value);
        }, safeDelay);
        return () => {
            clearTimeout(handler);
        };
    }, [value, safeDelay]);

    return debouncedValue;
}