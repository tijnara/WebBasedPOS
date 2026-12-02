// src/components/owner/DetailField.jsx
import React from 'react';
import { Copy, Check, ExternalLink } from 'lucide-react';
import { APPLE_GREEN_HEX } from './operatingHoursUtils';

export default function DetailField({
                                        label,
                                        value,
                                        mono = false,
                                        copyKey = null,
                                        href = null,
                                        copiedField,
                                        onCopy,
                                        accentColor = APPLE_GREEN_HEX,
                                    }) {
    return (
        <div className="p-3.5 rounded-2xl bg-slate-950/80 border border-slate-800/90 flex flex-col justify-between gap-1.5 min-w-0">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                {label}
            </span>
            <div className="flex items-center justify-between gap-2 min-w-0">
                {href && value ? (
                    <a
                        href={href}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: accentColor }}
                        className="text-sm font-semibold hover:underline truncate inline-flex items-center gap-1.5"
                    >
                        <span className="truncate">{value}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    </a>
                ) : (
                    <span
                        className={`text-sm font-semibold truncate ${
                            value ? 'text-white' : 'text-slate-500 italic'
                        } ${mono ? 'font-mono text-[13px]' : ''}`}
                        title={value || undefined}
                    >
                        {value || 'Not configured'}
                    </span>
                )}

                {copyKey && value && (
                    <button
                        type="button"
                        onClick={() => onCopy(copyKey, value)}
                        title="Copy to clipboard"
                        className="p-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-400 hover:text-white border border-slate-800 shrink-0 cursor-pointer transition-colors"
                    >
                        {copiedField === copyKey ? (
                            <Check className="w-3.5 h-3.5" style={{ color: accentColor }} />
                        ) : (
                            <Copy className="w-3.5 h-3.5" />
                        )}
                    </button>
                )}
            </div>
        </div>
    );
}