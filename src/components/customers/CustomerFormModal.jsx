// src/components/customers/CustomerFormModal.jsx
import React, { useEffect } from 'react';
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

export default function CustomerFormModal({
                                              isOpen,
                                              onOpenChange,
                                              onClose,
                                              editing,
                                              entryMode,
                                              setEntryMode,
                                              selectedExistingId,
                                              setSelectedExistingId,
                                              allCustomersList,
                                              name,
                                              setName,
                                              phone,
                                              setPhone,
                                              email,
                                              setEmail,
                                              address,
                                              setAddress,
                                              linkSales,
                                              setLinkSales,
                                              isMutating,
                                              isDemo,
                                              onSave,
                                              preventEnterReload
                                          }) {
    const isExistingMode = entryMode === 'existing';
    const isEditDetailsMode = Boolean(editing) && entryMode === 'edit';

    useEffect(() => {
        if (isOpen && editing && isExistingMode && !selectedExistingId) {
            setSelectedExistingId(String(editing.id));
        }
    }, [isOpen, editing, isExistingMode, selectedExistingId, setSelectedExistingId]);

    const handleSelectExistingChange = (id) => {
        setSelectedExistingId(id);
        const found = allCustomersList.find((c) => String(c.id) === String(id));
        if (found) {
            setName(found.name || '');
            setPhone(found.phone && found.phone !== 'N/A' ? found.phone : '');
            setAddress(found.address && found.address !== 'N/A' ? found.address : '');
            setEmail(found.email && found.email !== 'N/A' ? found.email : '');
        }
    };

    const submitLabel = isMutating
        ? 'Saving...'
        : isExistingMode
            ? 'Merge to Customer'
            : editing
                ? 'Update Customer'
                : 'Save Customer';

    return (
        <Dialog open={isOpen} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 sm:max-w-[520px] w-full max-h-[90dvh] flex flex-col bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-3xl dark:[color-scheme:dark]">
                <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 shrink-0 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex items-center justify-between">
                    <div className="min-w-0 pr-2">
                        <DialogTitle className="text-base sm:text-lg font-black text-slate-900 dark:text-white tracking-tight truncate">
                            {isExistingMode
                                ? 'Add to Existing Customer'
                                : editing
                                    ? 'Edit Customer Details'
                                    : 'Customer Registration'}
                        </DialogTitle>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                            {isExistingMode
                                ? 'Attach details or additional names to an existing customer account.'
                                : editing
                                    ? 'Update customer delivery details.'
                                    : 'Register a new customer or attach records to an existing account.'}
                        </p>
                    </div>
                    <DialogCloseButton
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
                    />
                </DialogHeader>

                <div id="tour-cust-modal-mode-tabs" className="px-4 sm:px-6 pt-3 sm:pt-4 shrink-0">
                    <div className="flex bg-slate-100 dark:bg-slate-800 p-1 rounded-2xl border border-slate-200/80 dark:border-slate-700/80 gap-1">
                        {editing && (
                            <button
                                type="button"
                                onClick={() => {
                                    setEntryMode('edit');
                                    setName(editing.name || '');
                                    setPhone(editing.phone && editing.phone !== 'N/A' ? editing.phone : '');
                                    setAddress(editing.address && editing.address !== 'N/A' ? editing.address : '');
                                    setEmail(editing.email && editing.email !== 'N/A' ? editing.email : '');
                                }}
                                className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                    isEditDetailsMode
                                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                                }`}
                            >
                                Edit Details
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => {
                                setEntryMode('new');
                                setSelectedExistingId('');
                                setName('');
                                setPhone('');
                                setAddress('');
                                setEmail('');
                            }}
                            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                entryMode === 'new'
                                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            + Create New
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setEntryMode('existing');
                                if (!selectedExistingId && editing?.id) {
                                    setSelectedExistingId(String(editing.id));
                                }
                            }}
                            className={`flex-1 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                                isExistingMode
                                    ? 'bg-[#8DB600] text-white shadow-xs'
                                    : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                            }`}
                        >
                            Add Existing
                        </button>
                    </div>
                </div>

                <div onKeyDown={preventEnterReload} className="flex flex-col flex-1 min-h-0 overflow-hidden">
                    <div id="tour-cust-modal-fields" className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-6 py-4 space-y-3.5 sm:space-y-4">
                        {isExistingMode && (
                            <div className="p-3 sm:p-3.5 bg-lime-50/70 dark:bg-lime-950/30 rounded-2xl border border-lime-200 dark:border-lime-900/50 space-y-2">
                                <Label className="text-xs font-bold text-lime-900 dark:text-lime-300">
                                    Select Existing Customer Account <span className="text-rose-500">*</span>
                                </Label>
                                <select
                                    value={selectedExistingId}
                                    onChange={(e) => handleSelectExistingChange(e.target.value)}
                                    className="w-full h-10 px-3 text-xs font-bold bg-white dark:bg-slate-900 border border-lime-300 dark:border-lime-700 rounded-xl text-slate-900 dark:text-white focus:ring-2 focus:ring-[#8DB600] cursor-pointer"
                                >
                                    <option value="" className="bg-white dark:bg-slate-900">
                                        -- Choose Customer from Database --
                                    </option>
                                    {allCustomersList.map((c) => (
                                        <option key={c.id} value={c.id} className="bg-white dark:bg-slate-900">
                                            {c.name} {c.phone ? `(${c.phone})` : ''} {c.address ? `- ${c.address}` : ''}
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
                                disabled={isDemo || (isExistingMode && !selectedExistingId)}
                                className="h-10 mt-1 text-sm bg-slate-50 dark:bg-slate-800 rounded-xl border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white focus:border-[#8DB600] focus:ring-[#8DB600]"
                            />
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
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
                                    className="h-10 mt-1 text-xs font-mono bg-slate-50 dark:bg-slate-800 rounded-xl border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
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
                                    className="h-10 mt-1 text-xs bg-slate-50 dark:bg-slate-800 rounded-xl border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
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
                                className="h-10 mt-1 text-xs bg-slate-50 dark:bg-slate-800 rounded-xl border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white"
                            />
                        </div>

                        {!isEditDetailsMode && (
                            <div className="pt-1">
                                <label className="flex items-center gap-2 cursor-pointer select-none">
                                    <input
                                        type="checkbox"
                                        checked={linkSales}
                                        onChange={(e) => setLinkSales(e.target.checked)}
                                        className="w-4 h-4 rounded text-[#8DB600] focus:ring-[#8DB600] border-slate-300 shrink-0"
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
                        className="px-4 sm:px-6 py-3.5 sm:py-4 shrink-0 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-850 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-2 sm:gap-2.5"
                    >
                        <Button
                            variant="outline"
                            type="button"
                            onClick={onClose}
                            disabled={isMutating}
                            className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 bg-white dark:bg-slate-800 cursor-pointer w-full sm:w-auto"
                        >
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={onSave}
                            disabled={isMutating || isDemo}
                            className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer w-full sm:w-auto"
                        >
                            {submitLabel}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}