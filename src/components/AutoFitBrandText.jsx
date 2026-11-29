// src/components/AutoFitBrandText.jsx
import React, { useLayoutEffect, useRef, useState, useCallback } from 'react';

const useIsomorphicLayoutEffect =
    typeof window !== 'undefined' ? useLayoutEffect : React.useEffect;

/**
 * Automatically adjusts font size to fit a business name inside its container.
 * - Single-line mode (default): shrinks font-size down to `minFontSize` before truncating.
 * - Multi-line mode (`maxLines > 1`): allows wrapping up to `maxLines` while shrinking if needed.
 */
export default function AutoFitBrandText({
                                             text,
                                             maxFontSize = 18,
                                             minFontSize = 11,
                                             step = 1,
                                             maxLines = 1,
                                             className = '',
                                             style = {},
                                             children,
                                         }) {
    const containerRef = useRef(null);
    const textRef = useRef(null);
    const [fontSize, setFontSize] = useState(maxFontSize);

    const fitText = useCallback(() => {
        const container = containerRef.current;
        const el = textRef.current;
        if (!container || !el) return;

        // Reset to max size first so we measure natural width/height accurately
        let currentSize = maxFontSize;
        el.style.fontSize = `${currentSize}px`;

        const availableWidth = container.clientWidth;
        const availableHeight = container.clientHeight;
        if (availableWidth <= 0) return;

        if (maxLines <= 1) {
            // Single-line fit: shrink until scrollWidth fits within availableWidth
            while (currentSize > minFontSize && el.scrollWidth > availableWidth + 1) {
                currentSize = Math.max(minFontSize, currentSize - step);
                el.style.fontSize = `${currentSize}px`;
            }
        } else {
            // Multi-line fit: shrink until both width and height fit within container bounds
            const maxAllowedHeight =
                availableHeight > 0 ? availableHeight : currentSize * 1.25 * maxLines + 4;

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

    React.useEffect(() => {
        const container = containerRef.current;
        if (!container || typeof ResizeObserver === 'undefined') return;

        const observer = new ResizeObserver(() => {
            fitText();
        });
        observer.observe(container);

        if (document.fonts && document.fonts.ready) {
            document.fonts.ready.then(fitText).catch(() => {});
        }

        return () => observer.disconnect();
    }, [fitText]);

    const lineClampClass =
        maxLines <= 1
            ? 'whitespace-nowrap overflow-hidden text-ellipsis block'
            : maxLines === 2
                ? 'line-clamp-2 break-words block'
                : 'break-words block';

    return (
        <div
            ref={containerRef}
            className="min-w-0 flex-1 overflow-hidden"
        >
            <span
                ref={textRef}
                title={typeof text === 'string' ? text : undefined}
                style={{
                    ...style,
                    fontSize: `${fontSize}px`,
                    lineHeight: maxLines > 1 ? 1.15 : 1.2,
                }}
                className={`${lineClampClass} ${className}`}
            >
                {children ?? text}
            </span>
        </div>
    );
}