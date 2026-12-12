// src/components/pages/PageSettingsPage.jsx
import React, { useMemo } from 'react';
import PageSettings from '../dashboard/PageSettings';
import { withAuth } from '../../hooks/withAuth';
import { useStore } from '../../store/useStore';
import { isSameStoreAdmin } from '../../utils/storePermissions';

const DEMO_STORE_ID = 900001;

function PageSettingsPage() {
    const user = useStore((s) => s.user);
    const isDemo = Boolean(user?.isDemo || Number(user?.store_id) === DEMO_STORE_ID);
    const canEditSettings = useMemo(() => !isDemo && isSameStoreAdmin(user), [user, isDemo]);

    return (
        <div className="p-4 md:p-6 min-h-screen responsive-page text-slate-900 dark:text-slate-100">
            <div className="max-w-4xl mx-auto">
                <PageSettings isDemo={isDemo} readOnly={!canEditSettings} />
            </div>
        </div>
    );
}

export default withAuth(PageSettingsPage, { adminOnly: true });