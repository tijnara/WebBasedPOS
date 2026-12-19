# Security Review

**Review date:** 2026-12-19  
**Scope:** Audited custom auth, API routes, Demo Mode boundaries, and Supabase schema/policies across the repository.

## Findings

### HIGH — Plaintext password storage and missing user-table RLS

**Files and lines:** `supabase_schema.sql`, `src/lib/api.js`  
**Confidence:** 9/10

Legacy schema/auth flows must not store readable/plaintext passwords (`password_plain` removed from `src/lib/api.js`), and `public.users` must enforce RLS and server-verified authentication rather than trusting client-side `isadmin` or `user.id === 1` checks.

**Recommended remediation:** Migrate authentication to Supabase Auth or verified server-issued sessions, enable RLS on `public.users`, and revoke direct `anon` write grants.

### HIGH — Unconditional access policies on gallery and incentives

**File and lines:** `supabase_schema.sql`  
**Confidence:** 9/10

Policies granting `FOR ALL` with `USING (true)` / `WITH CHECK (true)` allow unauthorized reads or mutations.

**Recommended remediation:** Restrict writes to authenticated admin/staff roles and keep public reads limited to published storefront content.

### MEDIUM — Admin API authorization & environment parity

**Files and lines:** `src/pages/api/forgot-password.js`, `src/pages/api/contact.js`  
**Confidence:** 8/10

Privileged API routes now require a verified Bearer token or `X-Admin-Secret` for `PUT`, avoid silent anon-key fallback on admin mutations, and move forwarding webhooks to environment configuration.

**Recommended remediation:** Set `SUPABASE_SERVICE_ROLE_KEY`, `ADMIN_API_SECRET`, and `FORGOT_PASSWORD_FALLBACK_EMAIL` in production hosting; apply pending SQL migrations (including `public.debts.auto_post_expense` and date indexes) on staging first.