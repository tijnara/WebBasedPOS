// src/hooks/useInView.js
import { useEffect, useRef, useState } from 'react';

export const useInView = (options = {}) => {
    const ref = useRef(null);
    const [isInView, setIsInView] = useState(false);

    const {
        threshold = 0.1,
        root = null,
        rootMargin = '0px 0px -100px 0px',
        triggerOnce = true,
    } = options || {};

    const thresholdKey = Array.isArray(threshold) ? threshold.join(',') : threshold;

    useEffect(() => {
        if (triggerOnce && isInView) return undefined;

        const node = ref.current;
        if (!node) return undefined;

        if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
            setIsInView(true);
            return undefined;
        }

        const parsedThreshold =
            typeof thresholdKey === 'string' && thresholdKey.includes(',')
                ? thresholdKey.split(',').map(Number)
                : threshold;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsInView(true);
                    if (triggerOnce) {
                        observer.disconnect();
                    }
                } else if (!triggerOnce) {
                    setIsInView(false);
                }
            },
            {
                threshold: parsedThreshold,
                root,
                rootMargin,
            }
        );

        observer.observe(node);

        return () => observer.disconnect();
    }, [thresholdKey, threshold, root, rootMargin, triggerOnce, isInView]);

    return [ref, isInView];
};