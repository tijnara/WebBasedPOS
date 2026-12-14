import React from 'react';
import Head from 'next/head';
import RefillGameAnalyticsPage from '../components/dashboard/RefillGameAnalyticsPage';
import { useStore } from '../store/useStore';

export default function RefillGamePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return (
        <div className="refill-game-page responsive-page max-w-6xl mx-auto p-4 md:p-6 pb-28 md:pb-8 bg-transparent transition-colors">
            <Head>
                <title>Refill Simulator Data | Seaside POS</title>
            </Head>
            <RefillGameAnalyticsPage {...props} isDemo={isDemo} />
        </div>
    );
}