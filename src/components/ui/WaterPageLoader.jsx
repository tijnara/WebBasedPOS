// src/components/ui/WaterPageLoader.jsx
import React from 'react';

export default function WaterPageLoader({
                                            label = 'Loading station data...',
                                            variant = 'ripple', // 'ripple' | 'aqua-ring'
                                            fullscreen = false
                                        }) {
    const containerClass = fullscreen
        ? 'fixed inset-0 z-[140] flex flex-col items-center justify-center bg-slate-950/55 backdrop-blur-xs px-4'
        : 'flex flex-col items-center justify-center py-12 px-4 min-h-[180px]';

    return (
        <div
            role="status"
            aria-live="polite"
            aria-label={label}
            className={containerClass}
        >
            <style jsx>{`
                @keyframes seaside-aqua-spin {
                    to {
                        transform: rotate(360deg);
                    }
                }
                @keyframes seaside-water-ripple {
                    0% {
                        transform: scale(0.45);
                        opacity: 0.9;
                    }
                    100% {
                        transform: scale(1.85);
                        opacity: 0;
                    }
                }
                .seaside-aqua-ring {
                    width: 48px;
                    height: 48px;
                    border-radius: 9999px;
                    border: 4px solid rgba(14, 165, 233, 0.22);
                    border-top-color: #0284c7;
                    border-right-color: #10b981;
                    filter: drop-shadow(0 0 10px rgba(2, 132, 199, 0.45));
                    animation: seaside-aqua-spin 0.8s linear infinite;
                }
                .seaside-water-ripple-wrap {
                    position: relative;
                    width: 52px;
                    height: 52px;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }
                .seaside-water-ring {
                    position: absolute;
                    inset: 0;
                    border-radius: 9999px;
                    border: 2.5px solid #0284c7;
                    box-shadow: 0 0 12px rgba(2, 132, 199, 0.4);
                    animation: seaside-water-ripple 1.5s cubic-bezier(0.22, 1, 0.36, 1) infinite;
                }
                .seaside-water-ring--delayed {
                    border-color: #10b981;
                    animation-delay: 0.55s;
                }
                .seaside-water-core {
                    width: 12px;
                    height: 12px;
                    border-radius: 9999px;
                    background: linear-gradient(135deg, #0284c7, #10b981);
                    box-shadow: 0 0 10px rgba(16, 185, 129, 0.55);
                }
                @media (prefers-reduced-motion: reduce) {
                    .seaside-aqua-ring,
                    .seaside-water-ring,
                    .seaside-water-ring--delayed {
                        animation: none !important;
                    }
                }
            `}</style>

            {variant === 'aqua-ring' ? (
                <div className="seaside-aqua-ring" />
            ) : (
                <div className="seaside-water-ripple-wrap">
                    <span className="seaside-water-ring" />
                    <span className="seaside-water-ring seaside-water-ring--delayed" />
                    <span className="seaside-water-core" />
                </div>
            )}

            {label && (
                <p
                    className={`mt-3 text-xs font-bold tracking-wide ${
                        fullscreen
                            ? 'text-white'
                            : 'text-slate-600 dark:text-slate-300'
                    }`}
                >
                    {label}
                </p>
            )}
        </div>
    );
}