// src/components/ui/InlineWaterLoader.jsx
import React from 'react';

export default function InlineWaterLoader({
                                              text = 'Loading...',
                                              variant = 'neon-ring',
                                              className = ''
                                          }) {
    return (
        <div
            role="status"
            aria-live="polite"
            className={`flex flex-col items-center justify-center gap-3 py-10 px-4 ${className}`}
        >
            <style jsx>{`
                @keyframes seaside-neon-spin {
                    to {
                        transform: rotate(360deg);
                    }
                }
                @keyframes seaside-pulse-ring {
                    0% {
                        box-shadow: 0 0 0 0 rgba(14, 165, 233, 0.55);
                        transform: scale(0.92);
                    }
                    70% {
                        box-shadow: 0 0 0 20px rgba(14, 165, 233, 0);
                        transform: scale(1.04);
                    }
                    100% {
                        box-shadow: 0 0 0 0 rgba(14, 165, 233, 0);
                        transform: scale(0.92);
                    }
                }
                .seaside-neon-loader {
                    width: 42px;
                    height: 42px;
                    border: 4px solid rgba(14, 165, 233, 0.2);
                    border-top-color: #0ea5e9;
                    border-right-color: #10b981;
                    border-radius: 50%;
                    filter: drop-shadow(0 0 10px rgba(14, 165, 233, 0.45));
                    animation: seaside-neon-spin 0.8s linear infinite;
                }
                .seaside-pulse-loader {
                    width: 24px;
                    height: 24px;
                    border-radius: 50%;
                    background: #0ea5e9;
                    animation: seaside-pulse-ring 1.5s infinite;
                }
                @media (prefers-reduced-motion: reduce) {
                    .seaside-neon-loader,
                    .seaside-pulse-loader {
                        animation: none !important;
                    }
                }
            `}</style>

            {variant === 'pulse-ring' ? (
                <div className="seaside-pulse-loader" />
            ) : (
                <div className="seaside-neon-loader" />
            )}

            {text && (
                <span className="text-xs font-bold tracking-wide text-slate-500 dark:text-slate-400">
                    {text}
                </span>
            )}
        </div>
    );
}