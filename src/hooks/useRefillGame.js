// src/hooks/useRefillGame.js
import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const GUEST_STORAGE_KEY = 'goodledger_refill_guest_profile_v1';

const ADJECTIVES = [
    'Aqua', 'Crystal', 'Pure', 'Coastal', 'Splash',
    'Glacier', 'Fresh', 'Ocean', 'Mist', 'Tidal', 'Spring'
];

const NOUNS = [
    'Hydrator', 'Drop', 'Wave', 'Refiller', 'Ripple', 'Stream',
    'Sprinter', 'Bubble', 'Cascade', 'Pourer', 'Surfer', 'Oasis'
];

function resolveStoreId(override, userStoreId) {
    if (override === null) return null;
    if (override === undefined || override === '') {
        const parsed = Number(userStoreId);
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
    }
    const parsed = Number(override);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
}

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

export function useRefillGamePlayer(storeId = undefined) {
    const user = useStore((s) => s.user);
    const targetStoreId = resolveStoreId(storeId, user?.store_id);
    const [identity, setIdentity] = useState(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        if (user && user.id && !user.isDemo) {
            setIdentity({
                playerKey: `user_${user.id}`,
                playerName: (user.name || user.username || generateRandomGuestName()).trim(),
                isGuest: false
            });
            return;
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
                    return;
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
    }, [user]);

    const playerQuery = useQuery({
        queryKey: ['refill-game-player', targetStoreId ?? 'unresolved', identity?.playerKey],
        enabled: targetStoreId !== null && Boolean(identity?.playerKey),
        queryFn: async () => {
            if (!targetStoreId) return null;
            const { data, error } = await supabase
                .from('refill_game_players')
                .select('*')
                .eq('store_id', targetStoreId)
                .eq('player_key', identity.playerKey)
                .maybeSingle();

            if (error) throw error;
            return data || null;
        },
        staleTime: 1000 * 30
    });

    const rerollGuestName = useCallback(async () => {
        if (!identity || !identity.isGuest) return;
        const nextName = generateRandomGuestName();
        const updated = { ...identity, playerName: nextName };
        setIdentity(updated);

        try {
            window.localStorage.setItem(GUEST_STORAGE_KEY, JSON.stringify(updated));
        } catch {
            // Ignore storage errors
        }

        if (playerQuery.data && targetStoreId) {
            await supabase
                .from('refill_game_players')
                .update({ player_name: nextName, updated_at: new Date().toISOString() })
                .eq('store_id', targetStoreId)
                .eq('player_key', identity.playerKey);
        }
    }, [identity, playerQuery.data, targetStoreId]);

    return {
        identity,
        savedPlayer: playerQuery.data,
        isLoadingPlayer: playerQuery.isLoading,
        rerollGuestName
    };
}

export function useRefillGameLeaderboard(limit = 10, storeId = undefined) {
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['refill-game-leaderboard', targetStoreId ?? 'unresolved', limit],
        enabled: targetStoreId !== null,
        queryFn: async () => {
            if (!targetStoreId) return [];
            const { data, error } = await supabase
                .from('refill_game_players')
                .select('*')
                .eq('store_id', targetStoreId)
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
                               isPerfectSeal,
                               storeId = undefined
                           }) => {
            if (!identity?.playerKey) return null;

            const currentUser = useStore.getState().user;
            const resolvedStoreId = resolveStoreId(storeId, currentUser?.store_id);
            if (!resolvedStoreId) {
                throw new Error('A valid store_id is required to record a refill run.');
            }
            const nowIso = new Date().toISOString();

            const { error: logError } = await supabase.from('refill_game_logs').insert({
                store_id: resolvedStoreId,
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
                .eq('store_id', resolvedStoreId)
                .eq('player_key', identity.playerKey)
                .maybeSingle();

            const updatedRecord = {
                store_id: resolvedStoreId,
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

            const { data: savedPlayer, error: upsertError } = existing?.id
                ? await supabase
                    .from('refill_game_players')
                    .update(updatedRecord)
                    .eq('id', existing.id)
                    .eq('store_id', resolvedStoreId)
                    .select()
                    .single()
                : await supabase
                    .from('refill_game_players')
                    .insert([updatedRecord])
                    .select()
                    .single();

            if (upsertError) throw upsertError;
            return savedPlayer;
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['refill-game-player'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-leaderboard'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-dashboard'] });
        }
    });
}

export function useRefillGameDashboardData({ dateFrom = '', dateTo = '', storeId = undefined } = {}) {
    const userStoreId = useStore((s) => s.user?.store_id);
    const targetStoreId = resolveStoreId(storeId, userStoreId);

    return useQuery({
        queryKey: ['refill-game-dashboard', targetStoreId ?? 'unresolved', dateFrom, dateTo],
        enabled: targetStoreId !== null,
        queryFn: async () => {
            if (!targetStoreId) {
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

            const { data: players, error: playersError } = await supabase
                .from('refill_game_players')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('total_score', { ascending: false })
                .order('jugs_completed', { ascending: false })
                .limit(200);

            if (playersError) throw playersError;

            let logsQuery = supabase
                .from('refill_game_logs')
                .select('*')
                .eq('store_id', targetStoreId)
                .order('created_at', { ascending: false })
                .limit(300);

            if (dateFrom) {
                const startIso = new Date(`${dateFrom}T00:00:00+08:00`).toISOString();
                logsQuery = logsQuery.gte('created_at', startIso);
            }
            if (dateTo) {
                const endIso = new Date(`${dateTo}T23:59:59.999+08:00`).toISOString();
                logsQuery = logsQuery.lte('created_at', endIso);
            }

            const { data: logs, error: logsError } = await logsQuery;
            if (logsError) throw logsError;

            const safePlayers = players || [];
            const safeLogs = logs || [];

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

    return useMutation({
        mutationFn: async () => {
            const user = useStore.getState().user || currentUser;
            if (!user || user.isDemo || !isSameStoreAdmin(user)) {
                throw new Error('Only this store owner’s administrator can reset refill game data.');
            }
            const storeId = resolveStoreId(undefined, user?.store_id);
            if (!storeId) throw new Error('A valid store_id is required.');

            const { error: logsError } = await supabase
                .from('refill_game_logs')
                .delete()
                .eq('store_id', storeId);
            if (logsError) throw logsError;

            const { error: playersError } = await supabase
                .from('refill_game_players')
                .delete()
                .eq('store_id', storeId);
            if (playersError) throw playersError;

            await logActivity({
                user: { ...user, store_id: storeId },
                action: 'DELETE',
                entity_type: 'REFILL_GAME',
                description: 'Cleared Refill Simulator leaderboard and attempt logs'
            });
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['refill-game-dashboard'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-leaderboard'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-player'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        }
    });
}