import React from 'react';
import dynamic from 'next/dynamic';
import { useStore } from '../store/useStore';

const ReportPage = dynamic(() => import('../components/pages/ReportPage'), {
    ssr: false
});

export default function Report(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <ReportPage {...props} isDemo={isDemo} />;
}