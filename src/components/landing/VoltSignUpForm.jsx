// src/components/landing/VoltSignUpForm.jsx
import React from 'react';
import {
    Mail,
    Eye,
    EyeOff,
    Loader2,
    Check,
    User,
    Phone,
    AlertCircle
} from 'lucide-react';

export default function VoltSignUpForm({
                                           isDark,
                                           labelClass,
                                           inputClass,
                                           iconAccentClass,
                                           regName,
                                           setRegName,
                                           regEmail,
                                           setRegEmail,
                                           regPhoneDigits,
                                           onPhoneDigitsChange,
                                           regPassword,
                                           setRegPassword,
                                           regConfirmPassword,
                                           setRegConfirmPassword,
                                           showRegPassword,
                                           onToggleRegPassword,
                                           onInputFocus,
                                           onInputBlur,
                                           onSubmit,
                                           localRegError,
                                           regError,
                                           isSigningUp
                                       }) {
    return (
        <>
            <div className="text-center mb-3">
                <h2
                    className={`text-[22px] font-extrabold tracking-tight leading-tight ${
                        isDark ? 'text-white' : 'text-slate-900'
                    }`}
                >
                    Staff Registration
                </h2>
                <p
                    className={`text-[12px] mt-0.5 font-medium ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                >
                    Create a Seaside staff account for Admin approval.
                </p>
            </div>

            {(localRegError || regError) && (
                <div
                    className={`mb-2.5 px-3 py-1.5 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
                        isDark
                            ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                            : 'bg-rose-50 border-rose-300 text-rose-700'
                    }`}
                >
                    <AlertCircle
                        className={`w-4 h-4 shrink-0 ${
                            isDark ? 'text-rose-400' : 'text-rose-600'
                        }`}
                    />
                    <span>{localRegError || regError}</span>
                </div>
            )}

            <form onSubmit={onSubmit} className="space-y-2">
                <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                        FULL NAME
                    </label>
                    <div className="relative">
                        <div className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${iconAccentClass}`}>
                            <User className="w-4 h-4" />
                        </div>
                        <input
                            type="text"
                            required
                            value={regName}
                            onChange={(e) => setRegName(e.target.value)}
                            onFocus={() => onInputFocus('name')}
                            onBlur={onInputBlur}
                            placeholder="Juan Dela Cruz"
                            className={`w-full pl-10 pr-4 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                        />
                    </div>
                </div>

                <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                        EMAIL ADDRESS
                    </label>
                    <div className="relative">
                        <div className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${iconAccentClass}`}>
                            <Mail className="w-4 h-4" />
                        </div>
                        <input
                            type="email"
                            required
                            value={regEmail}
                            onChange={(e) => setRegEmail(e.target.value)}
                            onFocus={() => onInputFocus('email')}
                            onBlur={onInputBlur}
                            placeholder="staff@seaside.com"
                            className={`w-full pl-10 pr-4 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                        />
                    </div>
                </div>

                <div>
                    <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                        PHONE NUMBER (+63)
                    </label>
                    <div
                        className={`flex items-center border rounded-2xl overflow-hidden focus-within:ring-1 ${
                            isDark
                                ? 'bg-[#080e1b] border-[#1e293b] focus-within:border-lime-400 focus-within:ring-lime-400'
                                : 'bg-white border-emerald-900/15 focus-within:border-emerald-500 focus-within:ring-emerald-500/25'
                        }`}
                    >
                        <span
                            className={`px-3 py-1.5 text-xs font-extrabold border-r select-none flex items-center gap-1 ${
                                isDark
                                    ? 'text-lime-400 bg-[#0d1628] border-[#1e293b]'
                                    : 'text-emerald-700 bg-emerald-50/90 border-emerald-900/10'
                            }`}
                        >
                            <Phone className="w-3.5 h-3.5" />
                            +63
                        </span>
                        <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={10}
                            required
                            value={regPhoneDigits}
                            onChange={(e) => onPhoneDigitsChange(e.target.value)}
                            onFocus={() => onInputFocus('phone')}
                            onBlur={onInputBlur}
                            placeholder="9171234567"
                            className={`w-full px-3 py-1.5 bg-transparent text-[12.5px] focus:outline-none ${
                                isDark
                                    ? 'text-slate-100 placeholder-slate-500'
                                    : 'text-slate-900 placeholder-slate-400'
                            }`}
                        />
                    </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                            PASSWORD
                        </label>
                        <div className="relative">
                            <input
                                type={showRegPassword ? 'text' : 'password'}
                                required
                                value={regPassword}
                                onChange={(e) => setRegPassword(e.target.value)}
                                onFocus={() => onInputFocus('password')}
                                onBlur={onInputBlur}
                                placeholder="••••••••"
                                className={`w-full pl-3.5 pr-9 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                            />
                            <button
                                type="button"
                                onClick={onToggleRegPassword}
                                className={`absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer ${
                                    isDark
                                        ? 'text-slate-400 hover:text-slate-200'
                                        : 'text-slate-400 hover:text-slate-700'
                                }`}
                            >
                                {showRegPassword ? (
                                    <EyeOff className="w-3.5 h-3.5" />
                                ) : (
                                    <Eye className="w-3.5 h-3.5" />
                                )}
                            </button>
                        </div>
                    </div>

                    <div>
                        <label className={`block text-[10px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}>
                            CONFIRM
                        </label>
                        <input
                            type={showRegPassword ? 'text' : 'password'}
                            required
                            value={regConfirmPassword}
                            onChange={(e) => setRegConfirmPassword(e.target.value)}
                            onFocus={() => onInputFocus('password')}
                            onBlur={onInputBlur}
                            placeholder="••••••••"
                            className={`w-full px-3.5 py-1.5 border rounded-2xl text-[12.5px] focus:outline-none focus:ring-1 ${inputClass}`}
                        />
                    </div>
                </div>

                <div className="pt-1">
                    <button
                        type="submit"
                        disabled={isSigningUp}
                        className="w-full py-2.5 px-4 btn-neon-glow text-slate-950 font-black text-[13.5px] rounded-2xl flex items-center justify-center gap-2 cursor-pointer disabled:opacity-60"
                    >
                        {isSigningUp ? (
                            <>
                                <span>Submitting...</span>
                                <Loader2 className="w-4 h-4 animate-spin" />
                            </>
                        ) : (
                            <>
                                <span>Submit Staff Account</span>
                                <Check className="w-4 h-4 stroke-[2.5]" />
                            </>
                        )}
                    </button>
                </div>
            </form>
        </>
    );
}