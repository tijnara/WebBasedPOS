// src/components/navbar/AutoFitBrandText.jsx
import React, { useEffect, useState, useLayoutEffect, useRef, useCallback } from 'react';

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export function HamburgerIcon(props) {
    return (
        <svg {...props} stroke="currentColor" fill="none" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16m-7 6h7" />
        </svg>
    );
}

export function AutoFitBrandText({
                                     text,
                                     maxFontSize = 18,
                                     minFontSize = 12,
                                     step = 1,
                                     maxLines = 2,
                                     className = '',
                                     children,
                                 }) {
    const containerRef = useRef(null);
    const textRef = useRef(null);
    const [fontSize, setFontSize] = useState(maxFontSize);

    const fitText = useCallback(() => {
        const container = containerRef.current;
        const el = textRef.current;
        if (!container || !el) return;

        let currentSize = maxFontSize;
        el.style.fontSize = `${currentSize}px`;

        const availableWidth = container.clientWidth;
        if (availableWidth <= 0) return;

        if (maxLines <= 1) {
            while (currentSize > minFontSize && el.scrollWidth > availableWidth + 1) {
                currentSize = Math.max(minFontSize, currentSize - step);
                el.style.fontSize = `${currentSize}px`;
            }
        } else {
            const maxAllowedHeight = currentSize * 1.18 * maxLines + 2;
            while (
                currentSize > minFontSize &&
                (el.scrollWidth > availableWidth + 1 || el.scrollHeight > maxAllowedHeight + 1)
                ) {
                currentSize = Math.max(minFontSize, currentSize - step);
                el.style.fontSize = `${currentSize}px`;
            }
        }

        setFontSize((prev) => (prev === currentSize ? prev : currentSize));
    }, [maxFontSize, minFontSize, step, maxLines, text]);

    useIsomorphicLayoutEffect(() => {
        fitText();
    }, [fitText]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container || typeof ResizeObserver === 'undefined') return;

        const observer = new ResizeObserver(() => fitText());
        observer.observe(container);

        if (document.fonts?.ready) {
            document.fonts.ready.then(fitText).catch(() => {});
        }

        return () => observer.disconnect();
    }, [fitText]);

    const lineClass = maxLines === 2 ? 'line-clamp-2 break-words block' : 'truncate block';

    return (
        <div ref={containerRef} className="min-w-0 flex-1 overflow-hidden">
            <span
                ref={textRef}
                title={typeof text === 'string' ? text : undefined}
                style={{
                    fontSize: `${fontSize}px`,
                    lineHeight: maxLines > 1 ? 1.15 : 1.2,
                }}
                className={`${lineClass} ${className}`}
            >
                {children ?? text}
            </span>
        </div>
    );
}