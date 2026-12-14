import React from 'react';
import InventoryPage from '../components/pages/InventoryPage';
import { useStore } from '../store/useStore';

export default function InventoryRoutePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <InventoryPage {...props} isDemo={isDemo} />;
}