import React from 'react';
import UserManagementPage from '../components/pages/UserManagementPage';
import { useStore } from '../store/useStore';

export default function UserManagementRoutePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <UserManagementPage {...props} isDemo={isDemo} />;
}