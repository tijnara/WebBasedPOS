// src/hooks/useRefillGame.js
import { useState, useEffect, useCallback } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from './useActivityLogs';

const GUEST_STORAGE_KEY_PREFIX = 'goodledger_refill_guest_profile_v2';
const DEMO_STORE_ID = 900001;

const ADJECTIVES = [
    'Aqua',
    'Crystal',
    'Pure',
    'Coastal',
    'Splash',
    'Glacier',
    'Fresh',
    'Ocean',
    'Mist',
    'Tidal',
    'Spring',
];

const NOUNS = [
    'Hydrator',
    'Drop',
    'Wave',
    'Refiller',
    'Ripple',
    'Stream',
    'Sprinter',
    'Bubble',
    'Cascade',
    'Pourer',
    'Surfer',
    'Oasis',
];

function resolveStoreId(override, userStoreId, isDemo = false) {
    if (isDemo) return DEMO_STORE_ID;
    if (override === null) return null;
    if (override !== undefined && override !== '') {
        const parsedOverride = Number(override);
        return Number.isFinite(parsedOverride) &&
        parsedOverride > 0 &&
        parsedOverride !== DEMO_STORE_ID
            ? parsedOverride
            : null;
    }
    const parsedUser = Number(userStoreId);
    return Number.isFinite(parsedUser) &&
    parsedUser > 0 &&
    parsedUser !== DEMO_STORE_ID
        ? parsedUser
        : null;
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

function getSyntheticDemoLeaderboard() {
    const nowIso = new Date(Date.now() - 45 * 60 * 1000).toISOString();
    return [
        {
            id: 9951,
            store_id: DEMO_STORE_ID,
            player_key: 'demo_staff_1',
            player_name: 'Crystal Refiller #101 (Demo)',
            is_guest: false,
            total_score: 1450,
            best_single_score: 320,
            jugs_completed: 6,
            perfect_seals: 4,
            best_streak: 4,
            last_jug_type: 'round',
            updated_at: nowIso,
        },
        {
            id: 9952,
            store_id: DEMO_STORE_ID,
            player_key: 'demo_guest_2',
            player_name: 'Aqua Cascade #204 (Demo)',
            is_guest: true,
            total_score: 980,
            best_single_score: 260,
            jugs_completed: 4,
            perfect_seals: 2,
            best_streak: 2,
            last_jug_type: 'slim',
            updated_at: nowIso,
        },
    ];
}

function getSyntheticDemoGameLogs() {
    const now = Date.now();
    return [
        {
            id: 9961,
            store_id: DEMO_STORE_ID,
            player_key: 'demo_staff_1',
            player_name: 'Crystal Refiller #101 (Demo)',
            is_guest: false,
            jug_type: 'round',
            liters_filled: 20.0,
            grade: 'PERFECT SEAL',
            points_earned: 320,
            streak_count: 4,
            created_at: new Date(now - 35 * 60 * 1000).toISOString(),
        },
        {
            id: 9962,
            store_id: DEMO_STORE_ID,
            player_key: 'demo_guest_2',
            player_name: 'Aqua Cascade #204 (Demo)',
            is_guest: true,
            jug_type: 'slim',
            liters_filled: 19.8,
            grade: 'GOOD FILL',
            points_earned: 220,
            streak_count: 2,
            created_at: new Date(now - 70 * 60 * 1000).toISOString(),
        },
    ];
}

const EMPTY_GAME_SUMMARY = {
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
    topStreak: 0,
};

function computeGameDashboardSummary(safePlayers, safeLogs) {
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
        topStreak,
    };
}

export function useRefillGamePlayer(storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        Number(storeId) === DEMO_STORE_ID
    );
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);
    const [identity, setIdentity] = useState(null);

    useEffect(() => {
        if (typeof window === 'undefined') return;

        // Ephemeral in-memory player profile in Demo Mode: zero localStorage reads/writes
        if (isDemo) {
            setIdentity({
                playerKey: 'demo_sandbox_player',
                playerName: 'Demo Hydrator (Sandbox)',
                isGuest: true,
            });
            return;
        }

        if (user && user.id) {
            setIdentity({
                playerKey: `user_${user.id}`,
                playerName: (user.name || user.username || generateRandomGuestName()).trim(),
                isGuest: false,
            });
            return;
        }

        if (!targetStoreId) {
            setIdentity(null);
            return;
        }

        const scopedGuestKey = `${GUEST_STORAGE_KEY_PREFIX}_s${targetStoreId}`;

        try {
            const raw = window.localStorage.getItem(scopedGuestKey);
            if (raw) {
                const parsed = JSON.parse(raw);
                if (parsed?.playerKey && parsed?.playerName) {
                    setIdentity({
                        playerKey: parsed.playerKey,
                        playerName: parsed.playerName,
                        isGuest: true,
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
            isGuest: true,
        };

        try {
            window.localStorage.setItem(scopedGuestKey, JSON.stringify(freshProfile));
        } catch {
            // Ignore private-browsing storage limits
        }
        setIdentity(freshProfile);
    }, [user, isDemo, targetStoreId]);

    const playerQuery = useQuery({
        queryKey: [
            'refill-game-player',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            identity?.playerKey,
        ],
        enabled: isDemo || (targetStoreId !== null && Boolean(identity?.playerKey)),
        queryFn: async () => {
            if (isDemo || !targetStoreId || !identity?.playerKey) return null;

            const { data, error } = await supabase
                .from('refill_game_players')
                .select('*')
                .eq('store_id', targetStoreId)
                .eq('player_key', identity.playerKey)
                .maybeSingle();

            if (error) throw error;
            return data || null;
        },
        staleTime: 1000 * 30,
    });

    const rerollGuestName = useCallback(async () => {
        if (!identity || !identity.isGuest) return;
        const nextName = isDemo
            ? `${generateRandomGuestName()} (Demo)`
            : generateRandomGuestName();
        const updated = { ...identity, playerName: nextName };
        setIdentity(updated);

        // Strictly no localStorage or Supabase updates in Demo Mode
        if (isDemo || useStore.getState()?.user?.isDemo || !targetStoreId) {
            return;
        }

        try {
            const scopedGuestKey = `${GUEST_STORAGE_KEY_PREFIX}_s${targetStoreId}`;
            window.localStorage.setItem(scopedGuestKey, JSON.stringify(updated));
        } catch {
            // Ignore storage errors
        }

        if (playerQuery.data) {
            await supabase
                .from('refill_game_players')
                .update({ player_name: nextName, updated_at: new Date().toISOString() })
                .eq('store_id', targetStoreId)
                .eq('player_key', identity.playerKey);
        }
    }, [identity, isDemo, playerQuery.data, targetStoreId]);

    return {
        identity,
        savedPlayer: isDemo ? null : playerQuery.data,
        isLoadingPlayer: isDemo ? false : playerQuery.isLoading,
        rerollGuestName,
    };
}

export function useRefillGameLeaderboard(limit = 10, storeId = undefined) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        Number(storeId) === DEMO_STORE_ID
    );
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'refill-game-leaderboard',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            limit,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                return getSyntheticDemoLeaderboard().slice(0, limit);
            }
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
        staleTime: 1000 * 20,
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
                               storeId = undefined,
                           }) => {
            const currentUser = useStore.getState()?.user;
            if (
                currentUser?.isDemo ||
                Number(currentUser?.store_id) === DEMO_STORE_ID ||
                Number(storeId) === DEMO_STORE_ID ||
                identity?.playerKey === 'demo_sandbox_player'
            ) {
                throw new Error(
                    'Demo Mode is read-only. Refill Simulator runs are not recorded.'
                );
            }

            if (!identity?.playerKey) return null;

            const resolvedStoreId = resolveStoreId(storeId, currentUser?.store_id, false);
            if (!resolvedStoreId) {
                throw new Error('A valid store_id is required to record a refill run.');
            }
            const nowIso = new Date().toISOString();
            const safeLiters = Number((Number(litersFilled) || 0).toFixed(2));

            const { error: logError } = await supabase.from('refill_game_logs').insert({
                store_id: resolvedStoreId,
                player_key: identity.playerKey,
                player_name: identity.playerName,
                is_guest: Boolean(identity.isGuest),
                jug_type: jugType,
                liters_filled: safeLiters,
                grade,
                points_earned: Number(pointsEarned) || 0,
                streak_count: Number(streakCount) || 0,
                created_at: nowIso,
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
                total_score: Math.max(
                    Number(newTotalScore) || 0,
                    (existing?.total_score || 0) + (Number(pointsEarned) || 0)
                ),
                best_single_score: Math.max(
                    existing?.best_single_score || 0,
                    Number(pointsEarned) || 0
                ),
                jugs_completed: Math.max(
                    Number(newJugsCompleted) || 0,
                    (existing?.jugs_completed || 0) + (grade !== 'OVERFLOW' ? 1 : 0)
                ),
                perfect_seals: (existing?.perfect_seals || 0) + (isPerfectSeal ? 1 : 0),
                best_streak: Math.max(
                    existing?.best_streak || 0,
                    Number(streakCount) || 0
                ),
                last_jug_type: jugType,
                updated_at: nowIso,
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
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['refill-game-player'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-leaderboard'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-dashboard'] });
        },
    });
}

export function useRefillGameDashboardData({
                                               dateFrom = '',
                                               dateTo = '',
                                               storeId = undefined,
                                           } = {}) {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(
        user?.isDemo ||
        Number(user?.store_id) === DEMO_STORE_ID ||
        Number(storeId) === DEMO_STORE_ID
    );
    const targetStoreId = resolveStoreId(storeId, user?.store_id, isDemo);

    return useQuery({
        queryKey: [
            'refill-game-dashboard',
            isDemo ? 'demo-sandbox' : (targetStoreId ?? 'unresolved'),
            isDemo,
            dateFrom,
            dateTo,
        ],
        enabled: isDemo || targetStoreId !== null,
        queryFn: async () => {
            if (isDemo) {
                const demoPlayers = getSyntheticDemoLeaderboard();
                let demoLogs = getSyntheticDemoGameLogs();

                if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(String(dateFrom).trim())) {
                    const startMs = new Date(`${dateFrom.trim()}T00:00:00+08:00`).getTime();
                    demoLogs = demoLogs.filter(
                        (l) => new Date(l.created_at).getTime() >= startMs
                    );
                }
                if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(String(dateTo).trim())) {
                    const endMs = new Date(`${dateTo.trim()}T23:59:59.999+08:00`).getTime();
                    demoLogs = demoLogs.filter(
                        (l) => new Date(l.created_at).getTime() <= endMs
                    );
                }

                return {
                    players: demoPlayers,
                    logs: demoLogs,
                    summary: computeGameDashboardSummary(demoPlayers, demoLogs),
                };
            }

            if (!targetStoreId) {
                return {
                    players: [],
                    logs: [],
                    summary: EMPTY_GAME_SUMMARY,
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

            if (dateFrom && /^\d{4}-\d{2}-\d{2}$/.test(String(dateFrom).trim())) {
                const startIso = new Date(`${dateFrom.trim()}T00:00:00+08:00`).toISOString();
                logsQuery = logsQuery.gte('created_at', startIso);
            }
            if (dateTo && /^\d{4}-\d{2}-\d{2}$/.test(String(dateTo).trim())) {
                const endIso = new Date(`${dateTo.trim()}T23:59:59.999+08:00`).toISOString();
                logsQuery = logsQuery.lte('created_at', endIso);
            }

            const { data: logs, error: logsError } = await logsQuery;
            if (logsError) throw logsError;

            const safePlayers = players || [];
            const safeLogs = logs || [];

            return {
                players: safePlayers,
                logs: safeLogs,
                summary: computeGameDashboardSummary(safePlayers, safeLogs),
            };
        },
        staleTime: 1000 * 20,
    });
}

export function useResetRefillGameData() {
    const queryClient = useQueryClient();
    const currentUser = useStore((s) => s.user);

    return useMutation({
        mutationFn: async () => {
            const user = useStore.getState().user || currentUser;
            if (
                !user ||
                user.isDemo ||
                Number(user.store_id) === DEMO_STORE_ID ||
                !isSameStoreAdmin(user)
            ) {
                throw new Error(
                    'Only this store owner’s administrator can reset refill game data.'
                );
            }
            const storeId = resolveStoreId(undefined, user?.store_id, false);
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
                description: 'Cleared Refill Simulator leaderboard and attempt logs',
            });
        },
        onSuccess: () => {
            if (useStore.getState()?.user?.isDemo) return;
            queryClient.invalidateQueries({ queryKey: ['refill-game-dashboard'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-leaderboard'] });
            queryClient.invalidateQueries({ queryKey: ['refill-game-player'] });
            queryClient.invalidateQueries({ queryKey: ['activity-logs'] });
        },
    });
}