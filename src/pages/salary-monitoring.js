import React from 'react';
import SalaryMonitoringPage from '../components/pages/SalaryMonitoringPage';
import { useStore } from '../store/useStore';

export default function SalaryMonitoringRoutePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <SalaryMonitoringPage {...props} isDemo={isDemo} />;
}