DROP FUNCTION IF EXISTS public.get_dropped_off_customers(date, date);

CREATE FUNCTION public.get_dropped_off_customers(p_end_date date, p_start_date date)
    RETURNS TABLE(
                     customer_id bigint,
                     customer_name character varying,
                     phone character varying,
                     last_order_date timestamp with time zone,
                     previous_7_days_total numeric
                 )
    LANGUAGE plpgsql
SET search_path TO 'public'
AS $$
BEGIN
RETURN QUERY
    WITH current_period_customers AS (
        SELECT DISTINCT s.customerid
        FROM public.sales s
        WHERE (s.saletimestamp AT TIME ZONE 'Asia/Manila')::date >= p_start_date
          AND (s.saletimestamp AT TIME ZONE 'Asia/Manila')::date <= p_end_date
          AND s.customerid IS NOT NULL
    ),
    previous_period_customers AS (
        SELECT
            s.customerid,
            MAX(s.saletimestamp) AS last_order_date,
            SUM(s.totalamount) AS total_sales
        FROM public.sales s
        WHERE (s.saletimestamp AT TIME ZONE 'Asia/Manila')::date >= (p_start_date - interval '7 days')::date
          AND (s.saletimestamp AT TIME ZONE 'Asia/Manila')::date < p_start_date
          AND s.customerid IS NOT NULL
        GROUP BY s.customerid
    )
SELECT
    c.id,
    c.name,
    c.phone,
    ppc.last_order_date,
    ppc.total_sales
FROM previous_period_customers ppc
         JOIN public.customers c ON c.id = ppc.customerid
WHERE ppc.customerid NOT IN (SELECT customerid FROM current_period_customers);
END;
$$;