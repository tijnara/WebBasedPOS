// src/components/FloatingMessages.jsx
import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { Card, CardHeader, CardContent } from './ui';
import InlineWaterLoader from './ui/InlineWaterLoader';
import { formatDistanceToNow } from 'date-fns';
import { useStore } from '../store/useStore';

const MailIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
        <path strokeLinecap="round" strokeLinejoin="round" d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m21.75 0l-9-5.25L3 6.75m18.75 0l-9 5.25-9-5.25" />
    </svg>
);

export default function FloatingMessages() {
    const [mounted, setMounted] = useState(false);
    const [isOpen, setIsOpen] = useState(false);
    const [messages, setMessages] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const containerRef = useRef(null);

    const user = useStore(s => s.user);
    const isDemo = Boolean(user?.isDemo);

    const isAdmin = useMemo(() => {
        if (!user) return false;
        if (
            user.id === 1 ||
            user.isAdmin ||
            user.isadmin ||
            user.is_admin ||
            user.role_id === 1 ||
            user.roleId === 1
        ) {
            return true;
        }
        const role = String(user.role?.name || user.role || '').toLowerCase().trim();
        return ['admin', 'administrator', 'owner', 'superadmin', 'manager', 'head'].some((k) =>
            role.includes(k)
        );
    }, [user]);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };

        if (isOpen) {
            document.addEventListener('mousedown', handleClickOutside);
        }

        return () => {
            document.removeEventListener('mousedown', handleClickOutside);
        };
    }, [isOpen]);

    const fetchRecentMessages = useCallback(async () => {
        if (!isAdmin && !isDemo) {
            setMessages([]);
            setIsLoading(false);
            return;
        }

        setIsLoading(true);
        try {
            const resolvedId = user?.id ?? user?.user_id ?? user?.user?.id;
            const resolvedEmail = user?.email ?? user?.user?.email;
            const headers = {
                'Content-Type': 'application/json',
                ...(resolvedId != null && /^\d+$/.test(String(resolvedId))
                    ? { 'x-admin-user-id': String(resolvedId) }
                    : {}),
                ...(resolvedEmail ? { 'x-admin-email': String(resolvedEmail) } : {}),
                ...(isDemo ? { 'x-demo-mode': 'true' } : {}),
            };
            const res = await fetch(
                `/api/admin/messages?mode=unread_count&hours=24${isDemo ? '&isDemo=true' : ''}`,
                { headers }
            );
            const json = await res.json();
            if (res.ok && json?.ok && Array.isArray(json.data)) {
                setMessages(json.data);
            }
        } catch (err) {
            console.error('Floating messages fetch error:', err);
        } finally {
            setIsLoading(false);
        }
    }, [isAdmin, isDemo, user]);

    useEffect(() => {
        if (!user || (!isAdmin && !isDemo)) {
            setMessages([]);
            setIsLoading(false);
            return;
        }

        fetchRecentMessages();
        const refreshInterval = setInterval(fetchRecentMessages, 60 * 1000);

        return () => {
            clearInterval(refreshInterval);
        };
    }, [user, isAdmin, isDemo, fetchRecentMessages]);

    if (!mounted || !user || (!isAdmin && !isDemo)) return null;

    const floatingUI = (
        <div
            ref={containerRef}
            style={{
                position: 'fixed',
                bottom: '130px',
                right: '20px',
                zIndex: 2147483646,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end'
            }}
        >
            {isOpen && (
                <Card className="w-[85vw] sm:w-[300px] md:w-[320px] mb-4 shadow-2xl border-0 flex flex-col h-[28rem] md:h-[32rem] max-h-[70vh] bg-white">
                    <CardHeader className="bg-blue-100 py-3 flex justify-between items-center rounded-t-lg">
                        <h3 className="font-bold text-blue-800 flex items-center gap-2">
                            <MailIcon /> Recent Messages ({messages.length})
                        </h3>
                        <button onClick={() => setIsOpen(false)} className="text-blue-700 hover:text-blue-900 font-bold p-1">
                            ✕
                        </button>
                    </CardHeader>
                    <CardContent className="p-0 flex flex-grow overflow-hidden bg-blue-50/30">
                        <div className="flex-1 overflow-y-auto p-4 space-y-3">
                            {isLoading && !isDemo ? (
                                <div className="py-6 flex justify-center">
                                    <InlineWaterLoader text="Checking inbox..." variant="neon-ring" className="py-2 min-h-0" />
                                </div>
                            ) : messages.length === 0 ? (
                                <p className="text-center text-sm text-gray-500 mt-10">No messages received in the last 24 hours.</p>
                            ) : (
                                messages.map(msg => (
                                    <div key={msg.id} className="bg-white p-3 rounded shadow-sm text-sm border border-blue-100">
                                        <div className="flex justify-between items-start mb-2">
                                            <span className="font-semibold text-gray-800 truncate pr-2">{msg.email}</span>
                                            <span className="text-[10px] text-gray-400 whitespace-nowrap flex-shrink-0">
                                                {formatDistanceToNow(new Date(msg.created_at), { addSuffix: true })}
                                            </span>
                                        </div>
                                        <p className="whitespace-pre-wrap text-gray-600 leading-relaxed">{msg.message}</p>
                                    </div>
                                ))
                            )}
                        </div>
                    </CardContent>
                </Card>
            )}

            <button
                onClick={() => setIsOpen(!isOpen)}
                style={{
                    height: '48px', width: '48px',
                    backgroundColor: '#3b82f6',
                    color: '#ffffff',
                    borderRadius: '9999px',
                    boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    border: '2px solid #93c5fd',
                    cursor: 'pointer',
                    position: 'relative'
                }}
                aria-label="Toggle Recent Messages"
            >
                <div className="scale-90">
                    <MailIcon />
                </div>

                {!isOpen && messages.length > 0 && (
                    <div style={{
                        position: 'absolute',
                        top: '-2px',
                        right: '-2px',
                        backgroundColor: '#ef4444',
                        color: 'white',
                        fontSize: '10px',
                        fontWeight: 'bold',
                        height: '18px',
                        minWidth: '18px',
                        padding: '0 4px',
                        borderRadius: '9px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        border: '2px solid white',
                        boxShadow: '0 2px 4px rgba(0,0,0,0.2)',
                        animation: 'pulse 2s infinite'
                    }}>
                        {messages.length > 9 ? '9+' : messages.length}
                    </div>
                )}
            </button>
        </div>
    );

    return createPortal(floatingUI, document.body);
}