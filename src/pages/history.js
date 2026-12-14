import HistoryPage from '../components/pages/HistoryPage';
import { QueryClient, dehydrate } from '@tanstack/react-query';
import { supabase } from '../lib/supabaseClient';

export default HistoryPage;

export async function getServerSideProps() {
    const queryClient = new QueryClient();

    await queryClient.prefetchQuery({
        queryKey: ['sales'],
        queryFn: async () => {
            const { data, error } = await supabase
                .from('sales')
                .select('*')
                .order('created_at', { ascending: false })
                .limit(50);

            if (error) {
                console.warn('History SSR prefetch skipped:', error.message);
                return [];
            }
            return data || [];
        }
    });

    return {
        props: {
            dehydratedState: dehydrate(queryClient),
        },
    };
}