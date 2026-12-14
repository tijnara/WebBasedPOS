// src/hooks/useRefillGame.js
import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { logActivity } from './useActivityLogs';

const GUEST_STORAGE_KEY = 'seaside_refill_guest_profile_v1';
const PAGE_SIZE = 1000;

const ADJECTIVES = [
    'Aqua', 'Crystal', 'Seaside', 'Pure', 'Coastal', 'Splash',
    'Glacier', 'Fresh', 'Ocean', 'Mist', 'Tidal', 'Spring'
];

const NOUNS = [
    'Hydrator', 'Drop', 'Wave', 'Refiller', 'Ripple', 'Stream',
    'Sprinter', 'Bubble', 'Cascade', 'Pourer', 'Surfer', 'Oasis'
];

export function generateRandomGuestName() {
    const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
    const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
    const num = Math.floor(100 + Math.random() * 900);
    return `${adj} ${noun} #${num}`;
}

function createGuestKey() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        return `guest_${crypto.randomUUID()}`;
    }
    return `guest_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

async function fetchAllRefillGamePlayers() {
    let from = 0;
    let hasMore = true;
    const rows = [];

    while (hasMore) {
        const { data, error } = await supabase
            .from('refill_game_players')
            .select('*')
            .order('total_score', { ascending: false })
            .order('jugs_completed', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);

        if (error) throw error;

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

async function fetchAllRefillGameLogs({ dateFrom = '', dateTo = '' }) {
    let from = 0;
    let hasMore = true;
    const rows = [];

    const startIso = dateFrom
        ? new Date(`${dateFrom}T00:00:00+08:00`).toISOString()
        : null;
    const endIso = dateTo
        ? new Date(`${dateTo}T23:59:59.999+08:00`).toISOString()
        : null;

    while (hasMore) {
        let query = supabase
            .from('refill_game_logs')
            .select('*')
            .order('created_at', { ascending: false })
            .range(from, from + PAGE_SIZE - 1);

        if (startIso) query = query.gte('created_at', startIso);
        if (endIso) query = query.lte('created_at', endIso);

        const { data, error } = await query;
        if (error) throw error;

        if (data && data.length > 0) {
            rows.push(...data);
            if (data.length < PAGE_SIZE) {
                hasMore = false;
            } else {
                from += PAGE_SIZE;
            }
        } else {
            hasMore = false;
        }
    }

    return rows;
}

export function useRefillGamePlayer() {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo);
    const [identity, setIdentity] = useState(null);

    useEffect(() => {
        if (typeof window === 'undefined') return undefined;

        if (user && user.id && !isDemo) {
            setIdentity({
                playerKey: `user_${user.id}`,
                playerName: (user.name || user.username || generateRandomGuestName()).trim(),
                isGuest: false
            });
            return undefined;
        }

        if (isDemo) {
            setIdentity({
                playerKey: 'demo-player',
                playerName: 'Demo Player (Read-Only)',
                isGuest: true
            });
            return undefined;
        }

        try {
            const raw = window.localStorage.getItem(GUEST_STORAGE_KEY);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.playerKey && parsed?.playerName) {
                    setIdentity({
                        playerKey: parsed.playerKey,
                        playerName: parsed.playerName,
                        isGuest: true
                    });
                    return undefined;
                }
            }
        } catch {
            // Ignore storage parse errors
        }

        const freshProfile = {
            playerKey: createGuestKey(),
            playerName: generateRandomGuestName(),
            isGuest: true
        };

        try {
            window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(freshProfile));
        } catch {
            // Ignore private-browsing storage limits
        }
        setIdentity(freshProfile);
        return undefined;
    }, [user, isDemo]);

    const playerQuery = useQuery({
        queryKey: ['refill-game-player', isDemo, identity?.playerKey],
        enabled: Boolean(!isDemo && identity?.playerKey),
        queryFn: async () => {
            const { data, error } = await supabase
                .from('refill_game_players')
                .select('*')
                .eq('player_key', identity.playerKey)
                .maybeSingle();

            if (error) throw error;
            return data || null;
        },
        staleTime: 1000 * 30
    });

    const rerollGuestName = useCallback(async () => {
        if (!identity || !identity.isGuest || isDemo) return;
        const nextName = generateRandomGuestName();
        const updated = { ...identity, playerName: nextName };
        setIdentity(updated);

        try {
            window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
        } catch {
            // Ignore storage errors
        }

        if (playerQuery.data) {
            await supabase
                .from('refill_game_players')
                .update({ player_name: nextName, updated_at: new Date().toISOString() })
                .eq('player_key', identity.playerKey);
        }
    }, [identity, isDemo, playerQuery.data]);

    return {
        identity,
        savedPlayer: isDemo ? null : playerQuery.data,
        isLoadingPlayer: isDemo ? false : playerQuery.isLoading,
        rerollGuestName
    };
}

export function useRefillGameLeaderboard(limit = 10) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['refill-game-leaderboard', isDemo, limit],
        enabled: !isDemo,
        queryFn: async () => {
            if (isDemo) return [];
            const { data, error } = await supabase
                .from('refill_game_players')
                .select('*')
                .gt('total_score', 0)
                .order('total_score', { ascending: false })
                .order('jugs_completed', { ascending: false })
                .limit(limit);

            if (error) throw error;
            return data || [];
        },
        staleTime: 1000 * 20
    });
}

export function useRecordRefillRun() {
    const queryClient = useQueryClient();
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useMutation({
        mutationFn: async ({
                               identity,
                               jugType,
                               litersFilled,
                               grade,
                               pointsEarned,
                               streakCount,
                               newTotalScore,
                               newJugsCompleted,
                               isPerfectSeal
                           }) => {
            if (isDemo) return null;
            if (!identity?.playerKey) return null;

            const nowIso = new Date().toISOString();

            const { error: logError } = await supabase.from('refill_game_logs').insert({
                player_key: identity.playerKey,
                player_name: identity.playerName,
                is_guest: Boolean(identity.isGuest),
                jug_type: jugType,
                liters_filled: Number(litersFilled.toFixed(2)),
                grade,
                points_earned: pointsEarned,
                streak_count: streakCount,
                created_at: nowIso
            });

            if (logError) throw logError;

            const { data: existing } = await supabase
                .from('refill_game_players')
                .select('*')
                .eq('player_key', identity.playerKey)
                .maybeSingle();

            const updatedRecord = {
                player_key: identity.playerKey,
                player_name: identity.playerName,
                is_guest: Boolean(identity.isGuest),
                total_score: Math.max(newTotalScore, (existing?.total_score || 0) + pointsEarned),
                best_single_score: Math.max(existing?.best_single_score || 0, pointsEarned),
                jugs_completed: Math.max(
                    newJugsCompleted,
                    (existing?.jugs_completed || 0) + (grade !== 'OVERFLOW' ? 1 : 0)
                ),
                perfect_seals: (existing?.perfect_seals || 0) + (isPerfectSeal ? 1 : 0),
                best_streak: Math.max(existing?.best_streak || 0, streakCount),
                last_jug_type: jugType,
                updated_at: nowIso
            };

            const { data: savedPlayer, error: upsertError } = await supabase
                .from('refill_game_players')
                .upsert(updatedRecord, { onConflict: 'player_key' })
                .select()
                .single();

            if (upsertError) throw upsertError;
            return savedPlayer;
        },
        onSuccess: (_, variables) => {
            if (!isDemo) {
                queryClient.invalidateQueries({
                    queryKey: ['refill-game-player', isDemo, variables?.identity?.playerKey]
                });
                queryClient.invalidateQueries({ queryKey: ['refill-game-leaderboard'] });
                queryClient.invalidateQueries({ queryKey: ['refill-game-dashboard'] });
            }
        }
    });
}

export function useRefillGameDashboardData({ dateFrom = '', dateTo = '' } = {}) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));

    return useQuery({
        queryKey: ['refill-game-dashboard', isDemo, dateFrom, dateTo],
        enabled: !isDemo,
        queryFn: async () => {
            if (isDemo) {
                return {
                    players: [],
                    logs: [],
                    summary: {
                        totalPlayers: 0,
                        guestPlayersCount: 0,
                        staffPlayersCount: 0,
                        totalAttempts: 0,
                        perfectCount: 0,
                        goodCount: 0,
                        underfilledCount: 0,
                        overflowCount: 0,
                        perfectRate: 0,
                        roundCount: 0,
                        slimCount: 0,
                        avgLiters: 0,
                        highestScore: 0,
                        topStreak: 0
                    }
                };
            }

            const [safePlayers, safeLogs] = await Promise.all([
                fetchAllRefillGamePlayers(),
                fetchAllRefillGameLogs({ dateFrom, dateTo })
            ]);

            const guestPlayersCount = safePlayers.filter((p) => p.is_guest).length;
            const staffPlayersCount = safePlayers.filter((p) => !p.is_guest).length;

            const totalAttempts = safeLogs.length;
            const perfectCount = safeLogs.filter((l) => l.grade === 'PERFECT SEAL').length;
            const goodCount = safeLogs.filter((l) => l.grade === 'GOOD FILL').length;
            const underfilledCount = safeLogs.filter((l) => l.grade === 'UNDERFILLED').length;
            const overflowCount = safeLogs.filter((l) => l.grade === 'OVERFLOW').length;

            const roundCount = safeLogs.filter((l) => l.jug_type === 'round').length;
            const slimCount = safeLogs.filter((l) => l.jug_type === 'slim').length;

            const validLitersLogs = safeLogs.filter((l) => l.grade !== 'OVERFLOW');
            const avgLiters =
                validLitersLogs.length > 0
                    ? validLitersLogs.reduce((acc, l) => acc + Number(l.liters_filled || 0), 0) /
                    validLitersLogs.length
                    : 0;

            const highestScore =
                safePlayers.length > 0
                    ? Math.max(...safePlayers.map((p) => Number(p.total_score || 0)))
                    : 0;

            const topStreak =
                safePlayers.length > 0
                    ? Math.max(...safePlayers.map((p) => Number(p.best_streak || 0)))
                    : 0;

            return {
                players: safePlayers,
                logs: safeLogs,
                summary: {
                    totalPlayers: safePlayers.length,
                    guestPlayersCount,
                    staffPlayersCount,
                    totalAttempts,
                    perfectCount,
                    goodCount,
                    underfilledCount,
                    overflowCount,
                    perfectRate:
                        totalAttempts > 0 ? Math.round((perfectCount / totalAttempts) * 100) : 0,
                    roundCount,
                    slimCount,
                    avgLiters,
                    highestScore,
                    topStreak
                }
            };
        },
        staleTime: 1000 * 20
    });
}

export function useResetRefillGameData() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);
    const isDemo = Boolean(currentUser?.isDemo);

    return useMutation({
        mutationFn: async () => {
            if (isDemo) {
                throw new Error('Demo Mode is read-only. Resetting simulator data is disabled.');
            }

            const { error: logsError } = await supabase
                .from('refill_game_logs')
                .delete()
                .neq('id', 0);
            if (logsError) throw logsError;

            const { error: playersError } = await supabase
                .from('refill_game_players')
                .delete()
                .neq('id', 0);
            if (playersError) throw playersError;

            await logActivity({
                user: currentUser,
                action: 'DELETE',
                entity_type: 'REFILL_GAME',
                description: 'Cleared Refill Simulator leaderboard and attempt logs'
            });
        },
        onSuccess: () => {
            if (!isDemo) {
                queryClient.invalidateQueries({ queryKey: ['refill-game-dashboard'] });
                queryClient.invalidateQueries({ queryKey: ['refill-game-leaderboard'] });
                queryClient.invalidateQueries({ queryKey: ['refill-game-player'] });
                queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
            }
        }
    });
}