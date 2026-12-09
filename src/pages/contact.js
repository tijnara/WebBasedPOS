// src/pages/contact.js
import React, { useState, useEffect } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { Mail, Send, CheckCircle2, ArrowLeft } from 'lucide-react';
import { useStore } from '../store/useStore';

export default function ContactPage() {
    const router = useRouter();
    const user = useStore((s) => s.user);

    const [email, setEmail] = useState(user?.email || '');
    const [message, setMessage] = useState('');
    const [honeypot, setHoneypot] = useState('');
    const [submitting, setSubmitting] = useState(false);
    const [submitted, setSubmitted] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    useEffect(() => {
        if (!router.isReady) return;
        const prefillSubject =
            typeof router.query?.subject === 'string' ? router.query.subject.trim() : '';
        const prefillStore =
            typeof router.query?.store === 'string' ? router.query.store.trim() : '';

        if (prefillSubject && !message) {
            setMessage(prefillSubject);
        } else if (prefillStore && !message) {
            setMessage(`Hello GoodLedger Team, requesting assistance/activation for store "${prefillStore}".`);
        }
    }, [router.isReady, router.query?.subject, router.query?.store]); // eslint-disable-line react-hooks/exhaustive-deps

    const handleSubmit = async (e) => {
        e.preventDefault();
        setErrorMsg('');
        setSubmitting(true);

        try {
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    email: email.trim(),
                    message: message.trim(),
                    honeypot,
                    store_id: Number(user?.store_id) || 1,
                }),
            });

            const data = await response.json().catch(() => ({}));
            if (!response.ok) {
                throw new Error(data?.message || 'Failed to send message.');
            }

            setSubmitted(true);
            setMessage('');
        } catch (err) {
            setErrorMsg(err?.message || 'Could not send your message.');
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="min-h-screen bg-[#f3f8f1] dark:bg-[#07090e] text-slate-900 dark:text-slate-100 flex items-center justify-center p-4 sm:p-6">
            <Head>
                <title>Contact Us | GoodLedger</title>
            </Head>

            <div className="w-full max-w-lg rounded-[28px] bg-white/85 dark:bg-[#121621]/88 backdrop-blur-2xl border border-white/95 dark:border-white/[0.1] p-6 sm:p-8 shadow-xl space-y-6">
                <div className="flex items-center justify-between gap-3 border-b border-slate-200/75 dark:border-white/[0.08] pb-4">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-[#6abf45]/15 border border-[#6abf45]/35 text-[#4d942d] dark:text-[#7ed957] flex items-center justify-center">
                            <Mail className="w-5 h-5" />
                        </div>
                        <div>
                            <h1 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                                Contact GoodLedger
                            </h1>
                            <p className="text-xs text-slate-500 dark:text-slate-400">
                                Support, subscription plans, or store activation requests.
                            </p>
                        </div>
                    </div>

                    <Link
                        href={user ? '/pos' : '/'}
                        className="inline-flex items-center gap-1 text-xs font-bold text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>{user ? 'POS' : 'Home'}</span>
                    </Link>
                </div>

                {submitted ? (
                    <div className="rounded-2xl bg-[#6abf45]/12 border border-[#6abf45]/35 p-5 space-y-4">
                        <div className="flex items-center gap-2 text-[#3d7d22] dark:text-[#8ce864] font-extrabold text-sm">
                            <CheckCircle2 className="w-5 h-5 shrink-0" />
                            <span>Message Sent &amp; Saved!</span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">
                            Your inquiry has been logged and forwarded. We&apos;ll follow up shortly.
                        </p>
                        <button
                            type="button"
                            onClick={() => setSubmitted(false)}
                            className="px-4 py-2 rounded-xl bg-slate-900/5 dark:bg-white/[0.08] text-xs font-bold cursor-pointer"
                        >
                            Send Another Message
                        </button>
                    </div>
                ) : (
                    <form onSubmit={handleSubmit} className="space-y-4">
                        {errorMsg && (
                            <div className="p-3 rounded-xl bg-rose-500/12 border border-rose-500/40 text-rose-700 dark:text-rose-200 text-xs font-semibold">
                                {errorMsg}
                            </div>
                        )}

                        <input
                            type="text"
                            name="company_website"
                            tabIndex={-1}
                            autoComplete="off"
                            value={honeypot}
                            onChange={(e) => setHoneypot(e.target.value)}
                            className="hidden"
                            aria-hidden="true"
                        />

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                Your Email <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="email"
                                required
                                value={email}
                                onChange={(e) => setEmail(e.target.value)}
                                placeholder="you@business.com"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45]"
                            />
                        </div>

                        <div>
                            <label className="block text-xs font-bold text-slate-700 dark:text-slate-300 mb-1">
                                Message <span className="text-rose-500">*</span>
                            </label>
                            <textarea
                                rows={4}
                                required
                                value={message}
                                onChange={(e) => setMessage(e.target.value)}
                                placeholder="How can we help your station?"
                                className="w-full px-3.5 py-2.5 rounded-xl bg-white/80 dark:bg-[#0b0e16]/70 border border-slate-200 dark:border-white/12 text-sm text-slate-900 dark:text-white focus:outline-none focus:border-[#6abf45]"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            style={{
                                background: 'linear-gradient(135deg, #6abf45 0%, #2f9e5b 100%)',
                            }}
                            className="w-full py-2.5 px-4 rounded-xl text-white font-black text-sm inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
                        >
                            <Send className="w-4 h-4" />
                            <span>{submitting ? 'Sending...' : 'Send Message'}</span>
                        </button>
                    </form>
                )}
            </div>
        </div>
    );
}