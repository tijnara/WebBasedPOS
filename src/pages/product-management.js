import React from 'react';
import ProductManagementPage from '../components/pages/ProductManagementPage';
import { useStore } from '../store/useStore';

export default function ProductManagementRoutePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <ProductManagementPage {...props} isDemo={isDemo} />;
}