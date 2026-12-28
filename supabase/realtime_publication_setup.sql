-- Enable Supabase Realtime events for the POS tables that drive live views.
-- This does not grant data access; RLS policies still control which rows clients can receive.
DO $$
DECLARE
    table_name text;
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication
        WHERE pubname = 'supabase_realtime'
    ) THEN
        RAISE EXCEPTION 'Publication supabase_realtime does not exist';
    END IF;

    FOREACH table_name IN ARRAY ARRAY[
        'sales',
        'sale_items',
        'products',
        'stock_movements',
        'customers',
        'customer_debts',
        'expenses',
        'expense_categories',
        'employees',
        'debts',
        'debt_payments',
        'scanned_sales_logs',
        'shifts',
        'activity_logs',
        'user_categories',
        'articles',
        'business_settings',
        'gallery',
        'incentives',
        'debt_additions',
        'maintenance_history',
        'notes',
        'filter_configs',
        'filter_tracking',
        'product_3d_assets',
        'refill_game_logs',
        'refill_game_players',
        'vehicles',
        'water_test_schedules',
        'water_test_types'
    ] LOOP
        IF to_regclass(format('public.%I', table_name)) IS NOT NULL
            AND NOT EXISTS (
                SELECT 1
                FROM pg_publication_tables
                WHERE pubname = 'supabase_realtime'
                    AND schemaname = 'public'
                    AND tablename = table_name
            ) THEN
            EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', table_name);
        END IF;
    END LOOP;
END;
$$;