function AppFooter({ compact = false, offsetSidebar = false }) {
    return (
        <footer
            className={`fixed bottom-0 right-0 z-30 border-t border-slate-200/80 dark:border-slate-800/90 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md text-slate-600 dark:text-slate-400 transition-colors ${
                offsetSidebar ? 'left-0 md:left-64' : 'left-0'
            } ${compact ? 'py-1.5 px-3 sm:px-5 text-[11px]' : 'py-2 px-4 sm:px-6 text-xs'}`}
        >
            <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
                <div className="inline-flex items-center gap-2 min-w-0">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 dark:bg-lime-400 shrink-0" />
                    <span className="font-semibold text-slate-700 dark:text-slate-200 truncate">
                        Good<span className="text-emerald-700 dark:text-lime-400 font-extrabold">Ledger</span>
                    </span>
                </div>

                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 shrink-0">
                    by: <span className="font-bold text-slate-700 dark:text-slate-200">tijnara</span>
                </div>
            </div>
        </footer>
    );
}