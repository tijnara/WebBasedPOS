// src/components/layout/SidebarToggleButton.jsx
import React from 'react';
import { PanelLeftClose, PanelLeftOpen } from 'lucide-react';

export default function SidebarToggleButton({
                                                isCollapsed = false,
                                                onToggle,
                                                accentColor = '#10b981',
                                                className = '',
                                            }) {
    return (
        <button
            type="button"
            onClick={onToggle}
            title={isCollapsed ? 'Expand Sidebar (Ctrl+B)' : 'Collapse Sidebar (Ctrl+B)'}
            aria-label={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            aria-expanded={!isCollapsed}
            className={`group inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl border text-xs font-semibold transition-all duration-200 cursor-pointer select-none backdrop-blur-md shadow-2xs focus:outline-none focus-visible:ring-2 ${
                isCollapsed
                    ? 'bg-emerald-50/90 hover:bg-emerald-100/90 text-emerald-800 border-emerald-200/90'
                    : 'bg-white/65 hover:bg-white/95 text-slate-600 hover:text-slate-900 border-slate-200/80 hover:border-slate-300'
            } ${className}`}
            style={
                isCollapsed
                    ? { borderColor: `${accentColor}55` }
                    : undefined
            }
        >
            {isCollapsed ? (
                <PanelLeftOpen className="w-4 h-4 text-emerald-600 transition-transform duration-200 group-hover:scale-105 shrink-0" />
            ) : (
                <PanelLeftClose className="w-4 h-4 text-slate-500 group-hover:text-slate-800 transition-transform duration-200 group-hover:-translate-x-0.5 shrink-0" />
            )}
            <span className="hidden xl:inline tracking-tight">
                {isCollapsed ? 'Expand' : 'Collapse'}
            </span>
            <kbd className="hidden 2xl:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono font-medium rounded bg-slate-900/5 text-slate-500 border border-slate-200/70">
                Ctrl+B
            </kbd>
        </button>
    );
}