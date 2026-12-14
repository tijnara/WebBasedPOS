import React from 'react';
import ScannedLogsPage from '../components/pages/ScannedLogsPage';
import { useStore } from '../store/useStore';

export default function ScannedLogsRoute(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <ScannedLogsPage {...props} isDemo={isDemo} />;
}