import React from 'react';
import GalleryManagementPage from '../components/pages/GalleryManagementPage';
import { useStore } from '../store/useStore';

export default function GalleryManagementRoutePage(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return <GalleryManagementPage {...props} isDemo={isDemo} />;
}