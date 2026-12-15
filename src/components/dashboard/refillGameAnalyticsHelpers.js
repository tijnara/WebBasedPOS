// src/components/dashboard/refillGameAnalyticsHelpers.js
import React from 'react';
import { CheckCircle2, AlertTriangle } from 'lucide-react';

export const DEMO_REFILL_GAME_DATA = {
    summary: {
        totalPlayers: 3,
        guestPlayersCount: 2,
        staffPlayersCount: 1,
        totalAttempts: 6,
        perfectCount: 3,
        goodCount: 2,
        underfilledCount: 1,
        overflowCount: 0,
        perfectRate: 50,
        roundCount: 4,
        slimCount: 2,
        avgLiters: 19.65,
        highestScore: 850,
        topStreak: 3
    },
    players: [
        {
            id: 'demo-p-1',
            player_key: 'guest-demo-1',
            player_name: 'SeaBreeze Guest #1',
            is_guest: true,
            total_score: 850,
            jugs_completed: 3,
            perfect_seals: 2,
            best_streak: 3,
            last_jug_type: 'round',
            updated_at: '2026-12-14T14:20:00+08:00'
        },
        {
            id: 'demo-p-2',
            player_key: 'staff-demo-1',
            player_name: 'Demo Staff',
            is_guest: false,
            total_score: 620,
            jugs_completed: 2,
            perfect_seals: 1,
            best_streak: 2,
            last_jug_type: 'slim',
            updated_at: '2026-12-14T11:05:00+08:00'
        },
        {
            id: 'demo-p-3',
            player_key: 'guest-demo-2',
            player_name: 'Labrador Visitor',
            is_guest: true,
            total_score: 340,
            jugs_completed: 1,
            perfect_seals: 0,
            best_streak: 1,
            last_jug_type: 'round',
            updated_at: '2026-12-13T16:45:00+08:00'
        }
    ],
    logs: [
        {
            id: 'demo-l-1',
            player_name: 'SeaBreeze Guest #1',
            is_guest: true,
            jug_type: 'round',
            liters_filled: 20.0,
            grade: 'PERFECT SEAL',
            streak_count: 3,
            points_earned: 350,
            created_at: '2026-12-14T14:20:00+08:00'
        },
        {
            id: 'demo-l-2',
            player_name: 'Demo Staff',
            is_guest: false,
            jug_type: 'slim',
            liters_filled: 18.9,
            grade: 'GOOD FILL',
            streak_count: 2,
            points_earned: 220,
            created_at: '2026-12-14T11:05:00+08:00'
        }
    ]
};

export function formatManilaDateTime(isoString) {
    if (!isoString) return '—';
    try {
        return new Intl.DateTimeFormat('en-PH', {
            timeZone: 'Asia/Manila',
            month: 'short',
            day: '2-digit',
            year: 'numeric',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
        }).format(new Date(isoString));
    } catch {
        return isoString;
    }
}

export function getManilaTodayString() {
    try {
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(new Date());
    } catch {
        return '';
    }
}

export function getManilaDaysAgoString(days) {
    try {
        const d = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
        return new Intl.DateTimeFormat('en-CA', {
            timeZone: 'Asia/Manila',
            year: 'numeric',
            month: '2-digit',
            day: '2-digit'
        }).format(d);
    } catch {
        return '';
    }
}

export function GradeBadge({ grade }) {
    if (grade === 'PERFECT SEAL') {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-lime-100 dark:bg-lime-950/70 text-[#5f7d00] dark:text-lime-400">
                <CheckCircle2 className="w-3 h-3" />
                PERFECT SEAL
            </span>
        );
    }
    if (grade === 'GOOD FILL') {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-cyan-100 dark:bg-cyan-950/70 text-cyan-700 dark:text-cyan-300">
                GOOD FILL
            </span>
        );
    }
    if (grade === 'UNDERFILLED') {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300">
                UNDERFILLED
            </span>
        );
    }
    if (grade === 'OVERFLOW') {
        return (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black bg-rose-100 dark:bg-rose-950/70 text-rose-700 dark:text-rose-400">
                <AlertTriangle className="w-3 h-3" />
                OVERFLOW
            </span>
        );
    }
    return null;
}