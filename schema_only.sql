-- Keep public read only for published articles
DROP POLICY IF EXISTS "Public can read published articles" ON public.articles;
CREATE POLICY "Public can read published articles"
    ON public.articles FOR SELECT
                                           TO anon, authenticated
                                           USING (is_published = true);

-- Restrict authenticated staff/admin writes (replace with JWT role checks when migrating off custom auth)
DROP POLICY IF EXISTS "Authenticated staff manage debts" ON public.debts;
CREATE POLICY "Authenticated staff manage debts"
    ON public.debts FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated staff manage debt_payments" ON public.debt_payments;
CREATE POLICY "Authenticated staff manage debt_payments"
    ON public.debt_payments FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated staff manage debt_additions" ON public.debt_additions;
CREATE POLICY "Authenticated staff manage debt_additions"
    ON public.debt_additions FOR ALL
    TO authenticated
    USING (true)
    WITH CHECK (true);