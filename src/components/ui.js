// src/components/ui.js
import React from 'react';
import { createPortal } from 'react-dom';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs) {
    return twMerge(clsx(inputs));
}

export const Button = React.forwardRef(
    ({ className, variant = 'default', size = 'default', asChild = false, ...props }, ref) => {
        const Comp = asChild ? 'span' : 'button';
        const base = 'btn transition-all duration-150';
        const variants = {
            default: '',
            primary: 'btn--primary',
            outline:
                'btn--outline bg-white/65 dark:bg-slate-800/60 backdrop-blur-md border-white/80 dark:border-white/12 hover:bg-white/85 dark:hover:bg-slate-800/85',
            ghost: 'btn--ghost hover:bg-white/60 dark:hover:bg-white/10',
            destructive: 'btn--destructive',
            secondary:
                'btn--secondary bg-white/65 dark:bg-slate-800/65 backdrop-blur-md border border-white/75 dark:border-white/10',
            success: 'btn--success',
            warning: 'btn--warning',
            danger: 'btn--danger',
        };
        const sizes = {
            default: '',
            sm: 'btn--sm',
            lg: 'btn--lg',
            icon: 'btn--icon',
        };
        const classes = cn(base, variants[variant] || variants.default, sizes[size] || '', className);
        return React.createElement(Comp, { ref, className: classes, ...props });
    }
);
Button.displayName = 'Button';

export const Input = React.forwardRef(({ className, ...props }, ref) => (
    <input
        ref={ref}
        className={cn(
            'input bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/12 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white/92 dark:focus:bg-slate-900/85 focus:border-[#8DB600] dark:focus:border-lime-400 transition-all',
            className
        )}
        autoComplete="off"
        {...props}
    />
));
Input.displayName = 'Input';

export const Textarea = React.forwardRef(({ className, ...props }, ref) => (
    <textarea
        ref={ref}
        className={cn(
            'input min-h-[80px] bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/12 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:bg-white/92 dark:focus:bg-slate-900/85 focus:border-[#8DB600] dark:focus:border-lime-400 transition-all',
            className
        )}
        {...props}
    />
));
Textarea.displayName = 'Textarea';

export const Card = ({ children, className, ...props }) => (
    <div
        className={cn(
            'card glass-panel rounded-2xl border border-white/80 dark:border-white/10 transition-colors',
            className
        )}
        {...props}
    >
        {children}
    </div>
);

export const CardHeader = ({ children, className, ...props }) => (
    <div
        className={cn(
            'card__header border-b border-slate-200/60 dark:border-white/10 bg-white/35 dark:bg-slate-900/30',
            className
        )}
        {...props}
    >
        {children}
    </div>
);

export const CardContent = ({ children, className, ...props }) => (
    <div className={cn('card__content', className)} {...props}>
        {children}
    </div>
);

export const CardFooter = ({ children, className, ...props }) => (
    <div
        className={cn(
            'card__footer border-t border-slate-200/60 dark:border-white/10 bg-white/35 dark:bg-slate-900/30',
            className
        )}
        {...props}
    >
        {children}
    </div>
);

// --- GLASS PORTAL DIALOG ---
export const Dialog = ({
                           open,
                           children,
                           className,
                           style,
                           onOpenChange,
                           closeOnBackdropClick = false,
                       }) => {
    if (!open) return null;

    const portalNode =
        typeof document !== 'undefined'
            ? document.getElementById('modal-root') || document.body
            : null;

    if (!portalNode) return null;

    return createPortal(
        <div
            className={cn(
                'dialog-backdrop fixed inset-0 z-50 p-3 sm:p-4 flex items-center justify-center overflow-y-auto bg-slate-950/45 dark:bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-150',
                className
            )}
            style={style}
            onClick={(e) => {
                if (closeOnBackdropClick && e.target === e.currentTarget && onOpenChange) {
                    onOpenChange(false);
                }
            }}
        >
            {children}
        </div>,
        portalNode
    );
};

export const DialogContent = ({
                                  children,
                                  className,
                                  style,
                                  closeOnBackdropClick,
                                  ...props
                              }) => (
    <div
        className={cn(
            'glass-modal bg-white/85 dark:bg-slate-900/85 backdrop-blur-2xl border border-white/85 dark:border-white/12 rounded-2xl sm:rounded-3xl shadow-2xl relative w-full max-w-sm sm:max-w-md mx-auto flex flex-col overflow-hidden text-slate-900 dark:text-slate-100',
            className
        )}
        style={{
            maxHeight: 'calc(100dvh - 32px)',
            ...style,
        }}
        onClick={(e) => e.stopPropagation()}
        {...props}
    >
        {children}
    </div>
);

export const DialogHeader = ({ children, className }) => (
    <div
        className={cn(
            'dialog-header p-4 sm:px-5 border-b border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-800/45 flex justify-between items-start gap-4',
            className
        )}
    >
        {children}
    </div>
);

export const DialogTitle = ({ children, className }) => (
    <h2
        className={cn(
            'text-lg font-bold leading-none tracking-tight text-slate-900 dark:text-slate-100',
            className
        )}
    >
        {children}
    </h2>
);

export const DialogFooter = ({ children, className, style }) => (
    <div
        className={cn(
            'dialog-footer mt-auto p-4 sm:px-5 border-t border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-800/45 flex justify-end space-x-2',
            className
        )}
        style={style}
    >
        {children}
    </div>
);

export const DialogCloseButton = ({ onClick, className, ...props }) => (
    <button
        type="button"
        onClick={onClick}
        className={cn(
            'text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-white/60 dark:hover:bg-white/10 focus:outline-none rounded-xl p-1.5 -m-1 transition-colors cursor-pointer',
            className
        )}
        aria-label="Close"
        {...props}
    >
        <svg
            xmlns="http://www.w3.org/2000/svg"
            width="20"
            height="20"
            fill="currentColor"
            viewBox="0 0 16 16"
        >
            <path d="M4.646 4.646a.5.5 0 0 1 .708 0L8 7.293l2.646-2.647a.5.5 0 0 1 .708.708L8.707 8l2.647 2.646a.5.5 0 0 1-.708.708L8 8.707l-2.646 2.647a.5.5 0 0 1-.708-.708L7.293 8 4.646 5.354a.5.5 0 0 1 0-.708z" />
        </svg>
    </button>
);

export const Table = ({ children, className }) => (
    <div className={cn('table-wrap overflow-x-auto', className)}>
        <table className="table w-full">{children}</table>
    </div>
);

export const TableHeader = ({ children, className }) => (
    <thead
        className={cn(
            'table__head bg-white/50 dark:bg-slate-800/50 border-b border-slate-200/70 dark:border-white/10',
            className
        )}
    >
    {children}
    </thead>
);

export const TableBody = ({ children, className }) => (
    <tbody className={className}>{children}</tbody>
);

export const TableRow = ({ children, className }) => (
    <tr
        className={cn(
            'table__row border-b border-slate-200/60 dark:border-white/[0.07] hover:bg-white/55 dark:hover:bg-white/[0.04] transition-colors',
            className
        )}
    >
        {React.Children.toArray(children).filter(
            (child) => typeof child !== 'string' || child.trim() !== ''
        )}
    </tr>
);

export const TableHead = ({ children, className }) => (
    <th
        className={cn(
            'table__th px-2 py-3 text-left text-xs font-bold text-slate-500 dark:text-slate-300 uppercase tracking-wider',
            className
        )}
    >
        {children}
    </th>
);

export const TableCell = ({ children, className }) => (
    <td className={cn('table__td px-2 py-3 whitespace-nowrap dark:text-slate-200', className)}>
        {children}
    </td>
);

export const ScrollArea = ({ children, className }) => (
    <div className={cn('scroll-area overflow-auto', className)}>{children}</div>
);

export const LoadingSpinner = ({ className }) => (
    <svg
        className={cn('loading-spinner animate-spin h-5 w-5 text-white', className)}
        xmlns="http://www.w3.org/2000/svg"
        fill="none"
        viewBox="0 0 24 24"
    >
        <circle
            className="opacity-25"
            cx="12"
            cy="12"
            r="10"
            stroke="currentColor"
            strokeWidth="4"
        ></circle>
        <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
        ></path>
    </svg>
);

export const Label = ({ children, htmlFor, className }) => (
    <label
        htmlFor={htmlFor}
        className={cn('block text-sm font-semibold text-slate-700 dark:text-slate-200 mb-1', className)}
    >
        {children}
    </label>
);

export const Select = React.forwardRef(({ className, children, ...props }, ref) => (
    <select
        ref={ref}
        className={cn(
            'input bg-white/70 dark:bg-slate-900/60 backdrop-blur-md border border-slate-200/80 dark:border-white/12 text-slate-900 dark:text-slate-100 focus:bg-white/92 dark:focus:bg-slate-900/85 focus:border-[#8DB600] dark:focus:border-lime-400 transition-all',
            className
        )}
        {...props}
    >
        {children}
    </select>
));
Select.displayName = 'Select';

export default {};