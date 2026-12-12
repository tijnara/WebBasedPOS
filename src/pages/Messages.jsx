// src/pages/Messages.jsx
import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import Head from 'next/head';
import { useRouter } from 'next/router';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';
import { useStore } from '../store/useStore';
import { isSameStoreAdmin } from '../utils/storePermissions';
import { logActivity } from '../hooks/useActivityLogs';
import MessagesProductTour from '../components/messages/MessagesProductTour';
import {
  Mail,
  RefreshCw,
  Inbox,
  Calendar,
  Eye,
  X,
  Search,
  ShieldAlert,
  Reply,
  Trash2
} from 'lucide-react';

const DEMO_STORE_ID = 900001;

function getSyntheticDemoMessages() {
  const now = Date.now();
  return [
    {
      id: 9981,
      store_id: DEMO_STORE_ID,
      email: 'sunrise.demo@goodledger.app',
      message: 'Sample inquiry inside read-only Demo Sandbox: Requesting weekly 20L purified refill schedule.',
      created_at: new Date(now - 2 * 3600 * 1000).toISOString(),
    },
    {
      id: 9982,
      store_id: DEMO_STORE_ID,
      email: 'bakery.demo@goodledger.app',
      message: 'Sample message inside read-only Demo Sandbox: Confirming morning delivery slot.',
      created_at: new Date(now - 18 * 3600 * 1000).toISOString(),
    },
  ];
}

const formatManilaShortDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleDateString('en-US', {
      timeZone: 'Asia/Manila',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return '—';
  }
};

const formatManilaFullDate = (dateStr) => {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    if (Number.isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-US', {
      timeZone: 'Asia/Manila',
      dateStyle: 'full',
      timeStyle: 'short'
    });
  } catch {
    return '—';
  }
};

const MessagesPage = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const user = useStore((s) => s.user);
  const sessionLoaded = useStore((s) => s.sessionLoaded);
  const addToast = useStore((s) => s.addToast);

  const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
  const parsedStoreId = Number(user?.store_id);
  const targetStoreId = isDemo
      ? DEMO_STORE_ID
      : Number.isFinite(parsedStoreId) && parsedStoreId > 0 && parsedStoreId !== DEMO_STORE_ID
          ? parsedStoreId
          : null;

  const isSystemOwner = Boolean(
      user &&
      !isDemo &&
      targetStoreId === 1 &&
      isSameStoreAdmin(user)
  );

  const isAdmin = useMemo(() => {
    if (!user || isDemo || !targetStoreId) return false;
    return isSameStoreAdmin(user, { store_id: targetStoreId });
  }, [user, isDemo, targetStoreId]);

  const canAccessInbox = Boolean(user && (isDemo || isAdmin));

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedMessage, setSelectedMessage] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [deletingId, setDeletingId] = useState(null);
  const [isBulkDeleting, setIsBulkDeleting] = useState(false);

  const searchInputRef = useRef(null);
  const selectAllRef = useRef(null);

  useEffect(() => {
    if (!sessionLoaded) return;
    if (!user) {
      router.replace('/');
      return;
    }
    if (!canAccessInbox) {
      addToast?.({
        title: 'Access Denied',
        description: 'Contact Messages is restricted to Administrators only.',
        variant: 'destructive'
      });
      router.replace('/pos');
    }
  }, [sessionLoaded, user, canAccessInbox, router, addToast]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && selectedMessage) {
        setSelectedMessage(null);
        return;
      }
      const activeTag = document.activeElement?.tagName;
      if (activeTag === 'INPUT' || activeTag === 'TEXTAREA' || activeTag === 'SELECT') return;
      if ((e.ctrlKey && e.key === 'f') || e.key === '/') {
        if (searchInputRef.current) searchInputRef.current.focus();
        e.preventDefault();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedMessage]);

  const fetchMessages = useCallback(async ({ silent = false } = {}) => {
    if (isDemo) {
      const demoList = getSyntheticDemoMessages();
      setMessages(demoList);
      setError(null);
      setLoading(false);
      return demoList;
    }

    if (!isAdmin || !targetStoreId) {
      setMessages([]);
      setLoading(false);
      return [];
    }

    try {
      if (!silent) {
        setLoading(true);
        setError(null);
      }

      let query = supabase
          .from('contact_messages')
          .select('id, store_id, email, message, created_at')
          .order('created_at', { ascending: false });

      if (!isSystemOwner) {
        query = query.eq('store_id', targetStoreId);
      }

      const { data, error: supabaseError } = await query;

      if (supabaseError) throw supabaseError;

      const list = data || [];
      setMessages(list);
      const validIds = new Set(list.map((m) => m.id));
      setSelectedIds((prev) => prev.filter((id) => validIds.has(id)));
      setSelectedMessage((prev) => (prev && validIds.has(prev.id) ? prev : null));

      if (typeof window !== 'undefined') {
        try {
          localStorage.setItem(
              `last_seen_contact_message_time_${targetStoreId}`,
              new Date().toISOString()
          );
        } catch {
          // Ignore storage restrictions
        }
      }

      return list;
    } catch (err) {
      console.error('Error fetching messages:', err.message);
      if (!silent) setError(err.message);
      return null;
    } finally {
      if (!silent) setLoading(false);
    }
  }, [isDemo, isAdmin, targetStoreId, isSystemOwner]);

  useEffect(() => {
    if (canAccessInbox) {
      fetchMessages();
    }
  }, [canAccessInbox, fetchMessages]);

  const filteredMessages = useMemo(() => {
    const q = searchTerm.toLowerCase().trim();
    if (!q) return messages;
    return messages.filter(
        (m) =>
            m.email?.toLowerCase().includes(q) ||
            m.message?.toLowerCase().includes(q)
    );
  }, [messages, searchTerm]);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);

  const allFilteredSelected = useMemo(() => {
    if (!filteredMessages.length) return false;
    return filteredMessages.every((m) => selectedSet.has(m.id));
  }, [filteredMessages, selectedSet]);

  const someFilteredSelected = useMemo(() => {
    if (!filteredMessages.length) return false;
    const count = filteredMessages.filter((m) => selectedSet.has(m.id)).length;
    return count > 0 && count < filteredMessages.length;
  }, [filteredMessages, selectedSet]);

  useEffect(() => {
    if (selectAllRef.current) {
      selectAllRef.current.indeterminate = someFilteredSelected;
    }
  }, [someFilteredSelected]);

  const toggleSelectMessage = (id) => {
    setSelectedIds((prev) =>
        prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    if (allFilteredSelected) {
      const filteredIdSet = new Set(filteredMessages.map((m) => m.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredIdSet.has(id)));
    } else {
      setSelectedIds((prev) => {
        const merged = new Set(prev);
        filteredMessages.forEach((m) => merged.add(m.id));
        return Array.from(merged);
      });
    }
  };

  const syncAfterDelete = async (deletedIds) => {
    const deletedSet = new Set(deletedIds);
    setMessages((prev) => prev.filter((m) => !deletedSet.has(m.id)));
    setSelectedIds((prev) => prev.filter((id) => !deletedSet.has(id)));
    if (selectedMessage && deletedSet.has(selectedMessage.id)) {
      setSelectedMessage(null);
    }
    await queryClient.invalidateQueries({ queryKey: ['recent-contact-messages-count'] });
    await queryClient.invalidateQueries({ queryKey: ['contact-messages'] });
    await fetchMessages({ silent: true });
  };

  const handleDeleteMessage = async (e, message) => {
    if (e?.stopPropagation) e.stopPropagation();
    if (isDemo || !isAdmin || !targetStoreId) {
      addToast?.({
        title: isDemo ? 'Demo Mode — Read-Only' : 'Admin Only',
        description: isDemo
            ? 'Deleting messages is disabled in the Demo Sandbox.'
            : 'Only store administrators can delete messages.',
        variant: isDemo ? 'warning' : 'destructive'
      });
      return;
    }
    if (!window.confirm(`Delete message from "${message.email}"?`)) return;

    const msgStoreId = Number(message.store_id) || targetStoreId;

    setDeletingId(message.id);
    try {
      let delQuery = supabase
          .from('contact_messages')
          .delete()
          .eq('id', message.id);

      if (!isSystemOwner) {
        delQuery = delQuery.eq('store_id', msgStoreId);
      }

      const { data: deletedRows, error: delError } = await delQuery.select('id');

      if (delError) throw delError;
      if (!Array.isArray(deletedRows) || deletedRows.length === 0) {
        await fetchMessages({ silent: true });
        throw new Error('No message row was deleted in the database. Check Row Level Security delete permissions.');
      }

      await syncAfterDelete([message.id]);

      await logActivity({
        user: { ...user, store_id: msgStoreId },
        action: 'DELETE',
        entity_type: 'MESSAGE',
        description: `Deleted contact message #${message.id} from "${message.email}" (Store #${msgStoreId})`
      });

      addToast?.({
        title: 'Message Deleted',
        description: 'Contact inquiry removed.',
        variant: 'success'
      });
    } catch (err) {
      addToast?.({
        title: 'Delete Failed',
        description: err.message || 'Could not delete message.',
        variant: 'destructive'
      });
    } finally {
      setDeletingId(null);
    }
  };

  const handleBulkDelete = async () => {
    if (!selectedIds.length || isBulkDeleting) return;
    if (isDemo || !isAdmin || !targetStoreId) {
      addToast?.({
        title: isDemo ? 'Demo Mode — Read-Only' : 'Admin Only',
        description: isDemo
            ? 'Deleting messages is disabled in the Demo Sandbox.'
            : 'Only store administrators can delete messages.',
        variant: isDemo ? 'warning' : 'destructive'
      });
      return;
    }

    const count = selectedIds.length;
    if (!window.confirm(`Delete ${count} selected ${count === 1 ? 'message' : 'messages'}? This cannot be undone.`)) {
      return;
    }

    setIsBulkDeleting(true);
    try {
      const idsToDelete = [...selectedIds];
      let delQuery = supabase
          .from('contact_messages')
          .delete()
          .in('id', idsToDelete);

      if (!isSystemOwner) {
        delQuery = delQuery.eq('store_id', targetStoreId);
      }

      const { data: deletedRows, error: delError } = await delQuery.select('id');

      if (delError) throw delError;
      const actuallyDeletedIds = Array.isArray(deletedRows) ? deletedRows.map((r) => r.id) : [];

      if (actuallyDeletedIds.length === 0) {
        await fetchMessages({ silent: true });
        throw new Error('No message rows were deleted in the database. Check Row Level Security delete permissions.');
      }

      await syncAfterDelete(actuallyDeletedIds);

      await logActivity({
        user: { ...user, store_id: targetStoreId },
        action: 'BULK_DELETE',
        entity_type: 'MESSAGE',
        description: `Deleted ${actuallyDeletedIds.length} contact messages (${actuallyDeletedIds.join(', ')}) in Store #${targetStoreId}`
      });

      addToast?.({
        title: 'Messages Deleted',
        description: `${actuallyDeletedIds.length} ${actuallyDeletedIds.length === 1 ? 'message' : 'messages'} removed.`,
        variant: 'success'
      });
    } catch (err) {
      addToast?.({
        title: 'Bulk Delete Failed',
        description: err.message || 'Could not delete selected messages.',
        variant: 'destructive'
      });
    } finally {
      setIsBulkDeleting(false);
    }
  };

  if (!sessionLoaded) {
    return (
        <div className="min-h-[60vh] flex items-center justify-center p-6 text-slate-400 text-xs sm:text-sm font-medium">
          <RefreshCw className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-[#8DB600] mr-2" />
          <span>Verifying administrator authorization...</span>
        </div>
    );
  }

  if (!user || !canAccessInbox) {
    return (
        <div className="min-h-[60vh] flex flex-col items-center justify-center p-6 text-center space-y-3">
          <div className="w-12 h-12 rounded-2xl bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h2 className="text-base font-black text-slate-900 dark:text-white">
            Administrator Access Required
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 max-w-sm">
            Only administrators can view customer contact messages. Redirecting...
          </p>
        </div>
    );
  }

  return (
      <div className="messages-page w-full max-w-7xl mx-auto px-1.5 py-2 sm:p-5 md:p-6 pb-24 md:pb-8 bg-transparent transition-colors space-y-2.5 sm:space-y-6">
        <Head>
          <title>Contact Messages | GoodLedger</title>
        </Head>

        <style>{`
                @media (max-width: 639px) {
                    .app:has(.messages-page) .container {
                        max-width: 100% !important;
                        width: 100% !important;
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                        margin-left: 0 !important;
                        margin-right: 0 !important;
                    }
                    .app:has(.messages-page) .main {
                        padding-left: 0 !important;
                        padding-right: 0 !important;
                    }
                }
            `}</style>

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2.5 sm:gap-4 px-0.5 sm:px-0">
          <div>
            <h1 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-slate-100 tracking-tight flex items-center gap-2">
              <Mail className="w-5 h-5 sm:w-6 sm:h-6 text-[#8DB600] dark:text-lime-400 shrink-0" />
              <span>Contact Messages</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Inquiries and feedback submitted through the customer-facing website contact form.
            </p>
          </div>

          <div
              id="tour-msg-header-actions"
              className="w-full sm:w-auto flex items-center gap-2 shrink-0"
          >
            {selectedIds.length > 0 && !isDemo && (
                <button
                    type="button"
                    onClick={handleBulkDelete}
                    disabled={isBulkDeleting}
                    className="flex-1 sm:flex-initial h-9 sm:h-10 inline-flex items-center justify-center gap-1.5 px-3.5 bg-rose-600 hover:bg-rose-700 text-white rounded-xl text-xs font-bold transition-all shadow-2xs cursor-pointer select-none disabled:opacity-50"
                >
                  <Trash2 className={`w-3.5 h-3.5 ${isBulkDeleting ? 'animate-pulse' : ''}`} />
                  <span>
                                {isBulkDeleting
                                    ? 'Deleting...'
                                    : `Delete Selected (${selectedIds.length})`}
                            </span>
                </button>
            )}

            <button
                type="button"
                onClick={() => fetchMessages()}
                disabled={loading || isBulkDeleting}
                className={`${selectedIds.length > 0 && !isDemo ? '' : 'w-full'} sm:w-auto h-9 sm:h-10 flex items-center justify-center gap-2 px-3.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-2xs cursor-pointer select-none disabled:opacity-60 shrink-0`}
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-[#8DB600] dark:text-lime-400' : ''}`} />
              <span>Refresh</span>
            </button>
          </div>
        </div>

        {!loading && !error && messages.length > 0 && (
            <div
                id="tour-msg-search-bar"
                className="bg-white dark:bg-slate-900 p-2.5 sm:p-3.5 rounded-xl sm:rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 sm:gap-3 transition-colors"
            >
              <div className="flex items-center gap-2.5 flex-1 w-full">
                {!isDemo && (
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer select-none shrink-0">
                      <input
                          type="checkbox"
                          checked={allFilteredSelected}
                          ref={(el) => {
                            if (el) el.indeterminate = someFilteredSelected;
                          }}
                          onChange={toggleSelectAllFiltered}
                          disabled={filteredMessages.length === 0 || isBulkDeleting}
                          className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                          aria-label="Select all filtered messages"
                      />
                      <span>Select All</span>
                    </label>
                )}

                <div className="relative flex-1 sm:max-w-md">
                  <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 pointer-events-none" />
                  <input
                      ref={searchInputRef}
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search by sender email or message... (/)"
                      className="w-full h-9 sm:h-10 pl-9 pr-8 bg-slate-50 dark:bg-slate-800/90 border border-slate-200 dark:border-slate-700 rounded-xl text-xs sm:text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 outline-none focus:border-[#8DB600] dark:focus:border-lime-500 focus:bg-white dark:focus:bg-slate-900 transition-colors"
                  />
                  {searchTerm && (
                      <button
                          type="button"
                          onClick={() => setSearchTerm('')}
                          aria-label="Clear search"
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-0.5 rounded-full cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 text-[11px] sm:text-xs text-slate-500 dark:text-slate-400 font-medium px-0.5 sm:px-0">
                {selectedIds.length > 0 && !isDemo && (
                    <button
                        type="button"
                        onClick={() => setSelectedIds([])}
                        className="text-rose-600 dark:text-rose-400 hover:underline font-semibold cursor-pointer"
                    >
                      Clear selection ({selectedIds.length})
                    </button>
                )}
                <span>
                            Showing <strong className="text-slate-900 dark:text-slate-100">{filteredMessages.length}</strong> of {messages.length} {messages.length === 1 ? 'message' : 'messages'}
                        </span>
              </div>
            </div>
        )}

        {loading ? (
            <div className="py-16 sm:py-20 text-center text-xs font-medium text-slate-400 dark:text-slate-500 flex flex-col items-center justify-center gap-2 bg-white dark:bg-slate-900 rounded-xl sm:rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xs">
              <RefreshCw className="w-6 h-6 animate-spin text-[#8DB600] dark:text-lime-400" />
              <span>Loading messages...</span>
            </div>
        ) : error ? (
            <div className="text-xs font-semibold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 p-3.5 sm:p-4 rounded-xl sm:rounded-2xl shadow-2xs">
              Error loading messages: {error}
            </div>
        ) : messages.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 sm:p-12 text-center rounded-xl sm:rounded-2xl shadow-2xs flex flex-col items-center justify-center transition-colors">
              <div className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-400 dark:text-slate-500 flex items-center justify-center mb-3">
                <Inbox className="w-5 h-5 sm:w-6 sm:h-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">No messages found</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm">
                When users submit the website contact form, their inquiries and feedback will appear here.
              </p>
            </div>
        ) : filteredMessages.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 text-center rounded-xl sm:rounded-2xl shadow-2xs text-xs text-slate-400">
              No messages matched &ldquo;{searchTerm}&rdquo;.
            </div>
        ) : (
            <>
              <div id="tour-msg-mobile-list" className="block md:hidden space-y-2">
                {filteredMessages.map((message) => {
                  const isChecked = !isDemo && selectedSet.has(message.id);
                  return (
                      <div
                          key={message.id}
                          onClick={() => setSelectedMessage(message)}
                          className={`bg-white dark:bg-slate-900 p-3 rounded-xl border shadow-2xs space-y-2 active:bg-slate-50 dark:active:bg-slate-800/60 transition-colors cursor-pointer ${
                              isChecked
                                  ? 'border-[#8DB600] dark:border-lime-500/70 bg-lime-50/20 dark:bg-lime-950/10'
                                  : 'border-slate-200/90 dark:border-slate-800'
                          }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            {!isDemo && (
                                <input
                                    type="checkbox"
                                    checked={isChecked}
                                    onClick={(e) => e.stopPropagation()}
                                    onChange={() => toggleSelectMessage(message.id)}
                                    disabled={isBulkDeleting}
                                    className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#8DB600] focus:ring-[#8DB600] shrink-0 cursor-pointer"
                                    aria-label={`Select message from ${message.email}`}
                                />
                            )}
                            <div className="w-7 h-7 rounded-lg bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                              <Mail className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-bold text-xs sm:text-sm text-slate-900 dark:text-slate-100 truncate">
                                                {message.email}
                                            </span>
                          </div>

                          <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                                type="button"
                                onClick={() => setSelectedMessage(message)}
                                className="w-7 h-7 inline-flex items-center justify-center text-slate-600 dark:text-slate-300 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer"
                                title="View Full Message"
                                aria-label="View Full Message"
                            >
                              <Eye className="w-3.5 h-3.5" />
                            </button>
                            {!isDemo && (
                                <button
                                    type="button"
                                    onClick={(e) => handleDeleteMessage(e, message)}
                                    disabled={deletingId === message.id || isBulkDeleting}
                                    className="w-7 h-7 inline-flex items-center justify-center text-rose-600 dark:text-rose-400 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg cursor-pointer disabled:opacity-40"
                                    title="Delete Message"
                                    aria-label="Delete Message"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                            )}
                          </div>
                        </div>

                        <p className="text-xs text-slate-700 dark:text-slate-300 line-clamp-2 leading-relaxed bg-slate-50 dark:bg-slate-800/60 px-2.5 py-2 rounded-lg border border-slate-100 dark:border-slate-800">
                          {message.message}
                        </p>

                        <div className="flex items-center justify-between text-[11px] text-slate-400 dark:text-slate-500 pt-0.5">
                                        <span className="flex items-center gap-1 font-medium">
                                            <Calendar className="w-3 h-3 shrink-0" />
                                            <span>{formatManilaShortDate(message.created_at)}</span>
                                        </span>
                          <span className="text-[#5f7d00] dark:text-lime-400 font-bold">
                                            Read &rarr;
                                        </span>
                        </div>
                      </div>
                  );
                })}
              </div>

              <div
                  id="tour-msg-desktop-table"
                  className="hidden md:block bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 shadow-2xs overflow-hidden transition-colors"
              >
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs divide-y divide-slate-100 dark:divide-slate-800">
                    <thead className="bg-slate-50/80 dark:bg-slate-800/80 text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 border-b border-slate-200/80 dark:border-slate-800">
                    <tr>
                      {!isDemo && (
                          <th className="py-3 pl-5 pr-2 w-10 text-left">
                            <input
                                ref={selectAllRef}
                                type="checkbox"
                                checked={allFilteredSelected}
                                onChange={toggleSelectAllFiltered}
                                disabled={filteredMessages.length === 0 || isBulkDeleting}
                                className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                                aria-label="Select all messages"
                            />
                          </th>
                      )}
                      <th className="py-3 px-4 text-left">Sender Email</th>
                      <th className="py-3 px-4 text-left">Message</th>
                      <th className="py-3 px-4 text-left">Date Received</th>
                      <th className="py-3 px-5 text-right w-24">Actions</th>
                    </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 bg-white dark:bg-slate-900">
                    {filteredMessages.map((message) => {
                      const isChecked = !isDemo && selectedSet.has(message.id);
                      return (
                          <tr
                              key={message.id}
                              onClick={() => setSelectedMessage(message)}
                              className={`hover:bg-slate-50/70 dark:hover:bg-slate-800/50 transition-colors cursor-pointer ${
                                  isChecked ? 'bg-lime-50/30 dark:bg-lime-950/15' : ''
                              }`}
                          >
                            {!isDemo && (
                                <td className="py-3.5 pl-5 pr-2 w-10" onClick={(e) => e.stopPropagation()}>
                                  <input
                                      type="checkbox"
                                      checked={isChecked}
                                      onChange={() => toggleSelectMessage(message.id)}
                                      disabled={isBulkDeleting}
                                      className="w-4 h-4 rounded border-slate-300 dark:border-slate-600 text-[#8DB600] focus:ring-[#8DB600] cursor-pointer"
                                      aria-label={`Select message from ${message.email}`}
                                  />
                                </td>
                            )}
                            <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <div className="w-7 h-7 rounded-lg bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                                  <Mail className="w-3.5 h-3.5" />
                                </div>
                                <span className="truncate max-w-[220px]">{message.email}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-700 dark:text-slate-300 font-medium max-w-md">
                              <p className="line-clamp-2 leading-relaxed" title={message.message}>
                                {message.message}
                              </p>
                            </td>
                            <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                              <div className="flex items-center gap-1.5 font-medium">
                                <Calendar className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 shrink-0" />
                                <span>{formatManilaShortDate(message.created_at)}</span>
                              </div>
                            </td>
                            <td className="py-3.5 px-5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                              <div className="inline-flex items-center justify-end gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setSelectedMessage(message)}
                                    className="w-7 h-7 inline-flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer"
                                    title="View Full Message"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                {!isDemo && (
                                    <button
                                        type="button"
                                        onClick={(e) => handleDeleteMessage(e, message)}
                                        disabled={deletingId === message.id || isBulkDeleting}
                                        className="w-7 h-7 inline-flex items-center justify-center text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 border border-slate-200 dark:border-slate-700 rounded-lg transition-colors cursor-pointer disabled:opacity-40"
                                        title="Delete Message"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                )}
                              </div>
                            </td>
                          </tr>
                      );
                    })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
        )}

        {selectedMessage && (
            <div
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-2.5 sm:p-4 animate-in fade-in duration-150"
                onClick={() => setSelectedMessage(null)}
            >
              <div
                  className="bg-white dark:bg-slate-900 rounded-2xl sm:rounded-3xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden"
                  onClick={(e) => e.stopPropagation()}
              >
                <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50/90 dark:bg-slate-800/80 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-lime-100 dark:bg-lime-950/60 text-[#5f7d00] dark:text-lime-400 flex items-center justify-center shrink-0">
                      <Mail className="w-4 h-4 stroke-[2.5]" />
                    </div>
                    <h3 className="font-extrabold text-sm sm:text-base text-slate-900 dark:text-slate-100">
                      Message Details
                    </h3>
                  </div>
                  <button
                      type="button"
                      onClick={() => setSelectedMessage(null)}
                      className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="p-4 sm:p-6 space-y-3.5 sm:space-y-4 text-xs sm:text-sm">
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">From</span>
                    <a
                        href={`mailto:${selectedMessage.email}`}
                        className="font-bold text-slate-900 dark:text-slate-100 hover:text-[#8DB600] dark:hover:text-lime-400 transition-colors break-all"
                    >
                      {selectedMessage.email}
                    </a>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block">Received On (Manila)</span>
                    <span className="text-slate-600 dark:text-slate-300 font-medium">
                                    {formatManilaFullDate(selectedMessage.created_at)}
                                </span>
                  </div>

                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider block mb-1">Message Body</span>
                    <div className="p-3.5 sm:p-4 rounded-xl sm:rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700/80 text-slate-800 dark:text-slate-200 leading-relaxed whitespace-pre-wrap max-h-60 overflow-y-auto font-sans">
                      {selectedMessage.message}
                    </div>
                  </div>
                </div>

                <div className="px-4 sm:px-6 py-3.5 sm:py-4 bg-slate-50/90 dark:bg-slate-800/80 border-t border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2">
                  {!isDemo ? (
                      <button
                          type="button"
                          onClick={(e) => handleDeleteMessage(e, selectedMessage)}
                          disabled={deletingId === selectedMessage.id || isBulkDeleting}
                          className="px-3.5 py-2 text-xs font-bold rounded-xl border border-rose-200 dark:border-rose-900/60 bg-rose-50 dark:bg-rose-950/40 text-rose-600 dark:text-rose-400 hover:bg-rose-100 dark:hover:bg-rose-900/50 transition-all cursor-pointer disabled:opacity-40 inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Delete</span>
                      </button>
                  ) : (
                      <span className="text-[11px] font-semibold text-slate-400">
                                    Demo Read-Only
                                </span>
                  )}

                  <div className="flex items-center gap-2">
                    {!isDemo && (
                        <a
                            href={`mailto:${selectedMessage.email}?subject=${encodeURIComponent('Re: GoodLedger Inquiry')}`}
                            className="px-4 py-2 text-xs font-bold rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white transition-all shadow-2xs inline-flex items-center gap-1.5"
                        >
                          <Reply className="w-3.5 h-3.5" />
                          <span>Reply</span>
                        </a>
                    )}
                    <button
                        type="button"
                        onClick={() => setSelectedMessage(null)}
                        className="px-4 sm:px-5 py-2 text-xs font-bold rounded-xl bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:bg-slate-800 dark:hover:bg-white transition-all cursor-pointer shadow-2xs"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            </div>
        )}

        <MessagesProductTour
            isMessagesLoading={loading}
            hasMessages={!loading && !error && filteredMessages.length > 0}
        />
      </div>
  );
};

export default MessagesPage;