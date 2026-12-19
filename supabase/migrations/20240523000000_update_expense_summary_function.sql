CREATE OR REPLACE FUNCTION public.get_expense_summary(p_month date DEFAULT NULL)
RETURNS TABLE(
    "dailyTotal" numeric,
    "weeklyTotal" numeric,
    "monthlyTotal" numeric,
    "grandTotal" numeric
)
LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
DECLARE
v_tz text := 'Asia/Manila';
    v_local_date date := COALESCE(p_month, (now() AT TIME ZONE v_tz)::date);
    v_today_start timestamptz := ((now() AT TIME ZONE v_tz)::date::timestamp AT TIME ZONE v_tz);
    v_week_start timestamptz := (date_trunc('week', (now() AT TIME ZONE v_tz)::timestamp) AT TIME ZONE v_tz);
    v_month_start timestamptz := (date_trunc('month', v_local_date::timestamp) AT TIME ZONE v_tz);
BEGIN
RETURN QUERY
SELECT
    (SELECT COALESCE(SUM(amount), 0) FROM public.expenses WHERE expense_date >= v_today_start AND expense_date < v_today_start + interval '1 day') AS "dailyTotal",
    (SELECT COALESCE(SUM(amount), 0) FROM public.expenses WHERE expense_date >= v_week_start AND expense_date < v_week_start + interval '1 week') AS "weeklyTotal",
                                                              (SELECT COALESCE(SUM(amount), 0) FROM public.expenses WHERE expense_date >= v_month_start AND expense_date < v_month_start + interval '1 month') AS "monthlyTotal",
                                                                                                                        (SELECT COALESCE(SUM(amount), 0) FROM public.expenses) AS "grandTotal";
END;
$$;