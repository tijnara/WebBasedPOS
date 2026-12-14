import React from 'react';
import CustomerManagementPage from '../components/pages/CustomerManagementPage';
import { useStore } from '../store/useStore';

export default function CustomerManagementRoutePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <CustomerManagementPage {...props} isDemo={isDemo} />;
}