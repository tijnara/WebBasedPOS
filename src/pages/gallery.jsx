import Head from 'next/head';
import GalleryManagementPage from '../components/pages/GalleryManagementPage';
import { useStore } from '../store/useStore';

export default function GalleryRoute(props) {
    const isDemo = useStore((s) => Boolean(s.user?.isDemo));
    return (
        <>
            <Head>
                <title>Gallery Management | Seaside WRS</title>
            </Head>
            <GalleryManagementPage {...props} isDemo={isDemo} />
        </>
    );
}