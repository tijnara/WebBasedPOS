// src/components/admin/AddRoleDialog.jsx
import React from 'react';
import {
    Button, Input, Label, Dialog, DialogContent, DialogHeader,
    DialogTitle, DialogFooter, DialogCloseButton
} from '../ui';
import Checkbox from '../ui/Checkbox';
import { preventEnterReload } from './userManagementUtils';

export default function AddRoleDialog({
                                          open,
                                          onOpenChange,
                                          onClose,
                                          newRoleName,
                                          setNewRoleName,
                                          newRoleIsAdmin,
                                          setNewRoleIsAdmin,
                                          onAddRole,
                                          isPending,
                                      }) {
    return (
        <Dialog open={open} onOpenChange={onOpenChange}>
            <DialogContent className="p-0 sm:max-w-md w-[95vw] sm:w-full bg-white dark:bg-slate-900 shadow-2xl border border-slate-200 dark:border-slate-800 overflow-hidden rounded-2xl sm:rounded-3xl dark:[color-scheme:dark]">
                <DialogHeader className="px-4 sm:px-6 py-3.5 sm:py-4 border-b border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/70 flex items-center justify-between">
                    <DialogTitle className="text-base font-black text-slate-900 dark:text-slate-100 tracking-tight">
                        Add New Role Category
                    </DialogTitle>
                    <DialogCloseButton type="button" onClick={onClose} className="p-1.5 rounded-full text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer" />
                </DialogHeader>
                <div onKeyDown={preventEnterReload}>
                    <div className="p-4 sm:p-6 space-y-4">
                        <div>
                            <Label htmlFor="newRoleName" className="text-xs font-bold text-slate-700 dark:text-slate-300">Role Name</Label>
                            <Input
                                id="newRoleName"
                                value={newRoleName}
                                onChange={(e) => setNewRoleName(e.target.value)}
                                placeholder="e.g., Manager, Cashier, Delivery Staff"
                                autoFocus
                                className="h-10 mt-1 text-xs rounded-xl bg-slate-50 dark:bg-slate-800/90 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100 focus:bg-white dark:focus:bg-slate-900"
                            />
                        </div>
                        <div className="flex items-center space-x-2 pt-1">
                            <Checkbox
                                id="newRoleIsAdmin"
                                checked={newRoleIsAdmin}
                                onChange={(e) => setNewRoleIsAdmin(e.target.checked)}
                            />
                            <Label htmlFor="newRoleIsAdmin" className="text-xs font-semibold text-slate-700 dark:text-slate-300 cursor-pointer">
                                Grant Administrator Privileges
                            </Label>
                        </div>
                    </div>
                    <DialogFooter className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 flex items-center justify-end gap-2.5">
                        <Button variant="outline" type="button" onClick={onClose} className="h-10 px-5 rounded-xl text-xs font-bold border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer">
                            Cancel
                        </Button>
                        <Button
                            type="button"
                            onClick={onAddRole}
                            disabled={isPending}
                            className="h-10 px-6 rounded-xl bg-[#8DB600] hover:bg-[#7ca000] text-white text-xs font-bold shadow-md cursor-pointer active:scale-95 transition-all"
                        >
                            {isPending ? 'Creating...' : 'Create Role'}
                        </Button>
                    </DialogFooter>
                </div>
            </DialogContent>
        </Dialog>
    );
}