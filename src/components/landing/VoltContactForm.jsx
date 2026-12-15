// src/components/landing/VoltContactForm.jsx
import React from 'react';
import { MapPin, Clock, Send } from 'lucide-react';

export default function VoltContactForm({
                                            isDark,
                                            labelClass,
                                            inputClass,
                                            iconAccentClass,
                                            physicalAddress,
                                            businessHours,
                                            facebookLink,
                                            contactStatus,
                                            contactEmail,
                                            setContactEmail,
                                            contactMessage,
                                            setContactMessage,
                                            contactLoading,
                                            onInputFocus,
                                            onInputBlur,
                                            onSubmit
                                        }) {
    return (
        <div className="space-y-2.5">
            <div>
                <h2
                    className={`text-[21px] font-extrabold tracking-tight ${
                        isDark ? 'text-white' : 'text-slate-900'
                    }`}
                >
                    Get in Touch
                </h2>
                <p
                    className={`text-xs mt-0.5 ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                >
                    Send a message directly to Seaside administration.
                </p>
            </div>

            <div
                className={`p-2.5 rounded-2xl border space-y-1 text-xs ${
                    isDark
                        ? 'bg-[#080e1b] border-[#1e293b] text-slate-300'
                        : 'bg-white border-emerald-900/10 text-slate-700 shadow-xs'
                }`}
            >
                <div className="flex items-start gap-2">
                    <MapPin className={`w-4 h-4 shrink-0 mt-0.5 ${iconAccentClass}`} />
                    <span>{physicalAddress}</span>
                </div>
                <div className="flex items-start gap-2">
                    <Clock
                        className={`w-4 h-4 shrink-0 mt-0.5 ${
                            isDark ? 'text-sky-400' : 'text-sky-600'
                        }`}
                    />
                    <span className="whitespace-pre-line">{businessHours}</span>
                </div>
                {facebookLink && (
                    <a
                        href={facebookLink}
                        target="_blank"
                        rel="noreferrer"
                        className={`inline-block font-bold hover:underline ${
                            isDark ? 'text-lime-400' : 'text-emerald-700'
                        }`}
                    >
                        Visit Official Facebook Page →
                    </a>
                )}
            </div>

            {contactStatus && (
                <div
                    className={`px-3 py-1.5 rounded-2xl text-xs font-bold border ${
                        contactStatus.type === 'success'
                            ? isDark
                                ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-200'
                                : 'bg-emerald-50 border-emerald-300 text-emerald-800'
                            : isDark
                                ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                                : 'bg-rose-50 border-rose-300 text-rose-700'
                    }`}
                >
                    {contactStatus.text}
                </div>
            )}

            <form onSubmit={onSubmit} className="space-y-2">
                <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                        YOUR EMAIL
                    </label>
                    <input
                        type="email"
                        required
                        value={contactEmail}
                        onChange={(e) => setContactEmail(e.target.value)}
                        onFocus={() => onInputFocus('email')}
                        onBlur={onInputBlur}
                        placeholder="you@example.com"
                        className={`w-full px-3.5 py-1.5 border rounded-2xl text-xs sm:text-sm focus:outline-none focus:ring-1 ${inputClass}`}
                    />
                </div>
                <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                        MESSAGE
                    </label>
                    <textarea
                        rows={2}
                        required
                        value={contactMessage}
                        onChange={(e) => setContactMessage(e.target.value)}
                        onFocus={() => onInputFocus('message')}
                        onBlur={onInputBlur}
                        placeholder="How can we help you?"
                        className={`w-full px-3.5 py-1.5 border rounded-2xl text-xs focus:outline-none focus:ring-1 ${inputClass}`}
                    />
                </div>
                <button
                    type="submit"
                    disabled={contactLoading}
                    className="w-full py-2.5 px-4 btn-neon-glow text-slate-950 font-black text-sm rounded-2xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                >
                    <Send className="w-4 h-4" />
                    <span>{contactLoading ? 'Sending...' : 'Send Message'}</span>
                </button>
            </form>
        </div>
    );
}