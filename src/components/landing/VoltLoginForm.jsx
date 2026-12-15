// src/components/landing/VoltLoginForm.jsx
import React from 'react';
import {
    Lock,
    Mail,
    Eye,
    EyeOff,
    ArrowRight,
    Loader2,
    AlertCircle,
    X
} from 'lucide-react';
import InlineWaterLoader from '../ui/InlineWaterLoader';

export default function VoltLoginForm({
                                          isDark,
                                          labelClass,
                                          inputClass,
                                          iconAccentClass,
                                          loginEmail,
                                          setLoginEmail,
                                          loginPassword,
                                          setLoginPassword,
                                          showPassword,
                                          onTogglePassword,
                                          onInputFocus,
                                          onInputBlur,
                                          onSubmit,
                                          onDemoClick,
                                          onSwitchCard,
                                          onForgotPassword,
                                          pendingApprovalInfo,
                                          onDismissPending,
                                          onNotifyAdmin,
                                          authError,
                                          isLoggingIn,
                                          isDemoLoading
                                      }) {
    const showLiveLoader = Boolean((isLoggingIn || isDemoLoading) && !isDemoLoading);

    return (
        <>
            <div className="text-center mb-3">
                <h1
                    className={`text-[24px] sm:text-[26px] font-extrabold tracking-tight leading-tight ${
                        isDark ? 'text-white' : 'text-slate-900'
                    }`}
                >
                    Welcome Back
                </h1>
                <p
                    className={`text-[12.5px] mt-0.5 font-medium ${
                        isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                >
                    Log in to your Seaside dashboard.
                </p>
            </div>

            {pendingApprovalInfo && (
                <div
                    className={`mb-3 p-2.5 rounded-2xl border text-xs space-y-1 ${
                        isDark
                            ? 'bg-amber-500/10 border-amber-400/30 text-amber-200'
                            : 'bg-amber-50 border-amber-300 text-amber-900'
                    }`}
                >
                    <div className="flex items-start justify-between gap-2">
                        <p
                            className={`font-extrabold ${
                                isDark ? 'text-amber-300' : 'text-amber-800'
                            }`}
                        >
                            {pendingApprovalInfo.title}
                        </p>
                        <button
                            type="button"
                            onClick={onDismissPending}
                            className={`cursor-pointer ${
                                isDark
                                    ? 'text-amber-300/70 hover:text-amber-200'
                                    : 'text-amber-700/70 hover:text-amber-900'
                            }`}
                        >
                            <X className="w-3.5 h-3.5" />
                        </button>
                    </div>
                    <p
                        className={`leading-snug ${
                            isDark ? 'text-amber-100/90' : 'text-amber-800/90'
                        }`}
                    >
                        {pendingApprovalInfo.message}
                    </p>
                    {onNotifyAdmin && (
                        <button
                            type="button"
                            onClick={onNotifyAdmin}
                            className={`text-[11px] font-extrabold hover:underline cursor-pointer ${
                                isDark ? 'text-lime-400' : 'text-emerald-700'
                            }`}
                        >
                            Follow up with Admin →
                        </button>
                    )}
                </div>
            )}

            {authError && (
                <div
                    role="alert"
                    className={`mb-3 px-3 py-2 rounded-2xl border text-xs font-bold flex items-center gap-2 ${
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
                    <span>{authError}</span>
                </div>
            )}

            <form onSubmit={onSubmit} className="space-y-2.5">
                <div>
                    <label
                        htmlFor="volt-email"
                        className={`block text-[10.5px] font-bold uppercase tracking-wider mb-1 ml-1 ${labelClass}`}
                    >
                        USERNAME OR EMAIL
                    </label>
                    <div className="relative">
                        <div
                            className={`absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none ${iconAccentClass}`}
                        >
                            <Mail className="w-4 h-4" />
                        </div>
                        <input
                            id="volt-email"
                            type="text"
                            required
                            value={loginEmail}
                            onChange={(e) => setLoginEmail(e.target.value)}
                            onFocus={() => onInputFocus('email')}
                            onBlur={onInputBlur}
                            placeholder="name@seaside.com"
                            className={`w-full pl-10 pr-4 py-2 border rounded-2xl text-[13px] focus:outline-none focus:ring-1 transition-all duration-200 ${inputClass}`}
                        />
                    </div>
                </div>

                <div>
                    <div className="flex items-center justify-between mb-1 px-1">
                        <label
                            htmlFor="volt-password"
                            className={`block text-[10.5px] font-bold uppercase tracking-wider ${labelClass}`}
                        >
                            PASSWORD
                        </label>
                        <button
                            type="button"
                            onClick={() => onForgotPassword?.(loginEmail)}
                            className={`text-[11px] font-bold transition-colors cursor-pointer ${
                                isDark
                                    ? 'text-lime-400 hover:text-lime-300'
                                    : 'text-emerald-700 hover:text-emerald-600'
                            }`}
                        >
                            Forgot?
                        </button>
                    </div>
                    <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                            <Lock className="w-4 h-4" />
                        </div>
                        <input
                            id="volt-password"
                            type={showPassword ? 'text' : 'password'}
                            required
                            value={loginPassword}
                            onChange={(e) => setLoginPassword(e.target.value)}
                            onFocus={() => onInputFocus('password')}
                            onBlur={onInputBlur}
                            placeholder="••••••••"
                            className={`w-full pl-10 pr-11 py-2 border rounded-2xl text-[13px] tracking-wide focus:outline-none focus:ring-1 transition-all duration-200 ${inputClass}`}
                        />
                        <button
                            type="button"
                            onClick={onTogglePassword}
                            aria-label="Toggle password visibility"
                            className={`absolute inset-y-0 right-0 pr-3.5 flex items-center transition-colors cursor-pointer ${
                                isDark
                                    ? 'text-slate-400 hover:text-slate-200'
                                    : 'text-slate-400 hover:text-slate-700'
                            }`}
                        >
                            {showPassword ? (
                                <EyeOff className="w-4 h-4" />
                            ) : (
                                <Eye className="w-4 h-4" />
                            )}
                        </button>
                    </div>
                </div>

                {showLiveLoader && (
                    <div className="flex justify-center pt-1">
                        <InlineWaterLoader text="" variant="neon-ring" className="py-1.5 min-h-0" />
                    </div>
                )}

                <div className="pt-1">
                    <button
                        type="submit"
                        disabled={isLoggingIn || isDemoLoading}
                        className="w-full py-2.5 px-4 btn-neon-glow text-slate-950 font-black text-[14px] rounded-2xl flex items-center justify-center gap-2 cursor-pointer select-none disabled:opacity-60"
                    >
                        {isLoggingIn ? (
                            <>
                                <span>Signing In...</span>
                                <Loader2 className="w-4 h-4 animate-spin" />
                            </>
                        ) : (
                            <>
                                <span>Sign In</span>
                                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                            </>
                        )}
                    </button>
                </div>

                <div className="text-center">
                    <p
                        className={`text-[12px] font-medium ${
                            isDark ? 'text-slate-400' : 'text-slate-600'
                        }`}
                    >
                        New Seaside staff?{' '}
                        <button
                            type="button"
                            onClick={() => onSwitchCard?.('signup')}
                            className={`font-bold underline underline-offset-2 cursor-pointer ${
                                isDark
                                    ? 'text-lime-400 hover:text-lime-300 decoration-lime-400/50'
                                    : 'text-emerald-700 hover:text-emerald-600 decoration-emerald-600/50'
                            }`}
                        >
                            Register an account
                        </button>
                    </p>
                </div>

                <div className="relative flex items-center justify-center my-1.5">
                    <div
                        className={`border-t w-full ${
                            isDark ? 'border-slate-800' : 'border-emerald-900/10'
                        }`}
                    />
                    <span
                        className={`px-2.5 text-[10px] font-extrabold tracking-wider uppercase rounded-full border ${
                            isDark
                                ? 'bg-[#0c1424] text-slate-400 border-slate-800'
                                : 'bg-white text-slate-500 border-emerald-900/10'
                        }`}
                    >
                        OR
                    </span>
                </div>

                <div>
                    <button
                        id="tour-demo-btn"
                        type="button"
                        disabled={isDemoLoading || isLoggingIn}
                        onClick={onDemoClick}
                        className={`w-full py-2 px-4 border font-bold text-[13px] rounded-2xl flex items-center justify-center gap-2 transition-all duration-200 cursor-pointer disabled:opacity-60 ${
                            isDark
                                ? 'bg-[#0a101d] hover:bg-[#111a2d] border-slate-800 hover:border-slate-700 text-white shadow-md'
                                : 'bg-white hover:bg-emerald-50/80 border-emerald-900/15 hover:border-emerald-500/40 text-slate-800 shadow-sm'
                        }`}
                    >
                        <span className={`${iconAccentClass} text-base leading-none font-bold`}>
                            +
                        </span>
                        <span>
                            {isDemoLoading ? 'Loading Demo...' : 'Try Demo Version'}
                        </span>
                    </button>
                </div>
            </form>
        </>
    );
}