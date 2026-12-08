// src/components/customers/CustomerFormModal.jsx
import React, { useState, useEffect } from 'react';
import {
    Button,
    Input,
    Label,
    Dialog,
    DialogContent,
    DialogHeader,
    DialogTitle,
    DialogFooter,
    DialogCloseButton
} from '../ui';
import CustomerRegistrationModalTour from './CustomerRegistrationModalTour';
import { preventEnterReload } from './customerFormatters';

export default function CustomerFormModal({
                                              isOpen,
                                              onOpenChange,
                                              editingCustomer,
                                              allCustomersList = [],
                                              isDemo = false,
                                              isMutating = false,
                                              onSaveCustomer
                                          }) {
    const [entryMode, setEntryMode] = useState('new');
    const [selectedExistingId, setSelectedExistingId] = useState('');
    const [linkSales, setLinkSales] = useState(true);
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [phone, setPhone] = useState('');
    const [address, setAddress] = useState('');

    useEffect(() => {
        if (!isOpen) return;

        if (editingCustomer) {
            setEntryMode('new');
            setSelectedExistingId('');
            setName(editingCustomer.name || '');
            setEmail(editingCustomer.email === 'N/A' ? '' : editingCustomer.email || '');
            setPhone(editingCustomer.phone === 'N/A' ? '' : editingCustomer.phone || '');
            setAddress(editingCustomer.address === 'N/A' ? '' : editingCustomer.address || '');
            setLinkSales(true);
        } else {
            setEntryMode('new');
            setSelectedExistingId('');
            setName('');
            setEmail('');
            setPhone('');
            setAddress('');
            setLinkSales(true);
        }
    }, [isOpen, editingCustomer]);

    const handleClose = () => {
        onOpenChange(false);
    };

    const handleSubmit = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (e?.stopPropagation) e.stopPropagation();

        const succeeded = await onSaveCustomer({
            editingCustomer,
            entryMode,
            selectedExistingId,
            name,
            email,
            phone,
            address,
            linkSales
        });

        if (succeeded) {
            handleClose();
        }
    };

    const isEditing = Boolean(editingCustomer);

    return (
        <>
            <Dialog open={isOpen} onOpenChange={onOpenChange}>
                <DialogContent className="glass-modal p-0 sm:max-w-[520px] w-full overflow-hidden rounded-3xl dark:[color-scheme:dark]">
                    <DialogHeader className="px-6 py-4 border-b border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-between">
                        <div>
                            <DialogTitle className="text-lg font-black text-slate-900 dark:text-white tracking-tight">
                                {isEditing ? 'Edit Customer Details' : 'Customer Registration'}
                            </DialogTitle>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                                {isEditing
                                    ? 'Update customer delivery details.'
                                    : 'Register a new customer or attach records to an existing account.'}
                            </p>
                        </div>
                        <DialogCloseButton onClick={handleClose} />
                    </DialogHeader>

                    {!isEditing && (
                        <div id="tour-cust-modal-mode-tabs" className="px-6 pt-4">
                            <div className="flex bg-white/50 dark:bg-slate-800/60 p-1 rounded-2xl border border-white/80 dark:border-white/10">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setEntryMode('new');
                                        setSelectedExistingId('');
                                    }}
                                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        entryMode === 'new'
                                            ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                                    }`}
                                >
                                    + Create New Customer
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setEntryMode('existing')}
                                    style={
                                        entryMode === 'existing'
                                            ? {
                                                background:
                                                    'linear-gradient(135deg, rgba(var(--store-accent-rgb, 106, 191, 69), 0.94) 0%, rgba(var(--store-accent-rgb, 106, 191, 69), 0.8) 100%)'
                                            }
                                            : undefined
                                    }
                                    className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                        entryMode === 'existing'
                                            ? 'text-white shadow-xs'
                                            : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                                    }`}
                                >
                                    🔗 Add to Existing Customer
                                </button>
                            </div>
                        </div>
                    )}

                    <div onKeyDown={preventEnterReload}>
                        <div id="tour-cust-modal-fields" className="p-6 space-y-4">
                            {entryMode === 'existing' && !isEditing && (
                                <div className="p-3.5 bg-lime-500/12 dark:bg-lime-950/35 rounded-2xl border border-lime-500/30 space-y-2">
                                    <Label className="text-xs font-bold text-lime-900 dark:text-lime-300">
                                        Select Existing Customer Account <span className="text-rose-500">*</span>
                                    </Label>
                                    <select
                                        value={selectedExistingId}
                                        onChange={(e) => {
                                            const id = e.target.value;
                                            setSelectedExistingId(id);
                                            const found = allCustomersList.find(
                                                (c) => String(c.id) === String(id)
                                            );
                                            if (found) {
                                                setName(found.name || '');
                                                if (found.phone) setPhone(found.phone);
                                                if (found.address) setAddress(found.address);
                                                if (found.email) setEmail(found.email);
                                            }
                                        }}
                                        className="w-full h-10 px-3 text-xs font-bold rounded-xl text-slate-900 dark:text-white cursor-pointer"
                                    >
                                        <option value="" className="bg-white dark:bg-slate-900">
                                            -- Choose Customer from Database --
                                        </option>
                                        {allCustomersList.map((c) => (
                                            <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900">
                                                {c.name} {c.phone ? `(${c.phone})` : ''}{' '}
                                                {c.address ? `- ${c.address}` : ''}
                                            </option>
                                        ))}
                                    </select>
                                    <p className="text-[10px] text-lime-800 dark:text-lime-400 font-medium leading-relaxed">
                                        Selecting an account will supplement missing contact/delivery fields without erasing previous records.
                                    </p>
                                </div>
                            )}

                            <div>
                                <Label htmlFor="customerName" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Full Name <span className="text-rose-500">*</span>
                                </Label>
                                <Input
                                    id="customerName"
                                    value={name}
                                    onChange={(e) => setName(e.target.value)}
                                    placeholder="e.g. Juan Dela Cruz"
                                    autoFocus={entryMode === 'new'}
                                    disabled={isDemo || (!isEditing && entryMode === 'existing' && !selectedExistingId)}
                                    className="h-10 mt-1 text-sm rounded-xl"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <Label htmlFor="customerPhone" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Phone Number
                                    </Label>
                                    <Input
                                        id="customerPhone"
                                        value={phone}
                                        onChange={(e) => setPhone(e.target.value)}
                                        placeholder="0917 123 4567"
                                        disabled={isDemo}
                                        className="h-10 mt-1 text-xs font-mono rounded-xl"
                                    />
                                </div>
                                <div>
                                    <Label htmlFor="customerEmail" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                        Email (Optional)
                                    </Label>
                                    <Input
                                        id="customerEmail"
                                        type="email"
                                        value={email}
                                        onChange={(e) => setEmail(e.target.value)}
                                        placeholder="customer@email.com"
                                        disabled={isDemo}
                                        className="h-10 mt-1 text-xs rounded-xl"
                                    />
                                </div>
                            </div>

                            <div>
                                <Label htmlFor="customerAddress" className="text-xs font-bold text-slate-700 dark:text-slate-300">
                                    Delivery Address / Landmark
                                </Label>
                                <Input
                                    id="customerAddress"
                                    value={address}
                                    onChange={(e) => setAddress(e.target.value)}
                                    placeholder="e.g. Purok 3, Brgy. Laois (Near Solar Dryer)"
                                    disabled={isDemo}
                                    className="h-10 mt-1 text-xs rounded-xl"
                                />
                            </div>

                            {!isEditing && (
                                <div className="pt-1">
                                    <label className="flex items-center gap-2 cursor-pointer select-none">
                                        <input
                                            type="checkbox"
                                            checked={linkSales}
                                            onChange={(e) => setLinkSales(e.target.checked)}
                                            className="w-4 h-4 rounded border-slate-300"
                                            style={{ accentColor: 'var(--store-accent, #6abf45)' }}
                                        />
                                        <span className="text-xs text-slate-600 dark:text-slate-300 font-medium">
                                            Auto-link all unassigned past sales matching this name to this profile
                                        </span>
                                    </label>
                                </div>
                            )}
                        </div>

                        <DialogFooter
                            id="tour-cust-modal-footer"
                            className="px-6 py-4 border-t border-slate-200/70 dark:border-white/10 bg-white/45 dark:bg-slate-900/50 flex items-center justify-end gap-2.5"
                        >
                            <Button
                                variant="outline"
                                type="button"
                                onClick={handleClose}
                                disabled={isMutating}
                                className="h-10 px-5 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                Cancel
                            </Button>
                            <Button
                                variant="primary"
                                type="button"
                                onClick={handleSubmit}
                                disabled={isMutating || isDemo}
                                className="h-10 px-6 rounded-xl text-xs font-bold cursor-pointer"
                            >
                                {isMutating
                                    ? 'Saving...'
                                    : isEditing
                                        ? 'Update Customer'
                                        : entryMode === 'new'
                                            ? 'Save Customer'
                                            : 'Merge to Customer'}
                            </Button>
                        </DialogFooter>
                    </div>
                </DialogContent>
            </Dialog>

            <CustomerRegistrationModalTour
                isModalOpen={isOpen}
                isEditing={isEditing}
            />
        </>
    );
}