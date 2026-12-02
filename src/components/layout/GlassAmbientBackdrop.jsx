// src/components/layout/GlassAmbientBackdrop.jsx
import React from 'react';

export default function GlassAmbientBackdrop() {
    return (
        <div
            aria-hidden="true"
            style={{
                backgroundImage:
                    'radial-gradient(circle at 12% 10%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.24) 0%, transparent 45%), radial-gradient(circle at 86% 14%, rgba(56, 189, 248, 0.16) 0%, transparent 46%), radial-gradient(circle at 50% 88%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.18) 0%, transparent 52%)',
            }}
            className="pointer-events-none fixed inset-0 z-0 overflow-hidden select-none transition-[background-image,colors] duration-500 bg-gradient-to-br from-[#e4f5dc] via-[#ebf8ff] to-[#dcfce7] dark:from-[#030812] dark:via-[#071324] dark:to-[#040d1a]"
        >
            {/* Left Sidebar & Brand Corner Glow (refracts through Sidebar) */}
            <div
                className="absolute -top-16 -left-20 w-[30rem] h-[34rem] rounded-full blur-3xl opacity-75 dark:opacity-35 transition-all duration-500"
                style={{
                    background:
                        'radial-gradient(circle, rgba(var(--store-accent-rgb, 106, 191, 69), 0.56) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.22) 48%, rgba(var(--store-accent-rgb, 106, 191, 69), 0) 72%)',
                }}
            />

            {/* Top Header & Right Action Bar Glow (refracts through Topbar) */}
            <div
                className="absolute -top-24 right-10 w-[34rem] h-[26rem] rounded-full blur-3xl opacity-75 dark:opacity-35 transition-all duration-500"
                style={{
                    background:
                        'radial-gradient(circle, rgba(56, 189, 248, 0.45) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.16) 50%, rgba(56, 189, 248, 0) 72%)',
                }}
            />

            {/* Center-Left Mid Glow (refracts through lower Sidebar & Table Cards) */}
            <div
                className="absolute top-1/2 -left-16 w-[26rem] h-[26rem] rounded-full blur-3xl opacity-65 dark:opacity-28 transition-all duration-500"
                style={{
                    background:
                        'radial-gradient(circle, rgba(var(--store-accent-rgb, 106, 191, 69), 0.36) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0) 70%)',
                }}
            />

            {/* Bottom Footer & Mobile TabBar Glow */}
            <div
                className="absolute -bottom-24 left-1/3 w-[38rem] h-[28rem] rounded-full blur-3xl opacity-75 dark:opacity-32 transition-all duration-500"
                style={{
                    background:
                        'radial-gradient(circle, rgba(var(--store-accent-rgb, 106, 191, 69), 0.48) 0%, rgba(56, 189, 248, 0.22) 52%, rgba(var(--store-accent-rgb, 106, 191, 69), 0) 75%)',
                }}
            />

            {/* Subtle architectural dot matrix */}
            <div
                className="absolute inset-0 opacity-[0.26] dark:opacity-[0.14]"
                style={{
                    backgroundImage:
                        'radial-gradient(rgba(71, 85, 105, 0.28) 1px, transparent 1px)',
                    backgroundSize: '24px 24px',
                }}
            />
        </div>
    );
}