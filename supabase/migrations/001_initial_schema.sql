-- ============================================================================
-- SemSite — Migration 001: Initial Database Schema, RLS, Functions & Seeds
-- Target: Supabase PostgreSQL
-- Idempotent: Pode ser re-executado com segurança no SQL Editor do Supabase.
-- ============================================================================

-- ============================================================================
-- 1. TABELAS (11 tabelas)
-- ============================================================================

-- 1.1 profiles
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users (id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  normalized_email TEXT NOT NULL UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.2 plans
CREATE TABLE IF NOT EXISTS public.plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  slug TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  price_cents INT NOT NULL DEFAULT 0 CHECK (price_cents >= 0),
  monthly_credits INT NOT NULL DEFAULT 0 CHECK (monthly_credits >= 0),
  gateway_product_id TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true
);

-- 1.3 subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  plan_id UUID NOT NULL REFERENCES public.plans (id) ON DELETE RESTRICT,
  status TEXT NOT NULL DEFAULT 'free',
  gateway_subscription_id TEXT,
  current_period_start TIMESTAMPTZ,
  current_period_end TIMESTAMPTZ,
  canceled_at TIMESTAMPTZ,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.4 credit_wallets
CREATE TABLE IF NOT EXISTS public.credit_wallets (
  user_id UUID PRIMARY KEY REFERENCES public.profiles (id) ON DELETE CASCADE,
  balance INT NOT NULL DEFAULT 0 CHECK (balance >= 0),
  monthly_quota INT NOT NULL DEFAULT 5 CHECK (monthly_quota >= 0),
  last_reset_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.5 credit_ledger
CREATE TABLE IF NOT EXISTS public.credit_ledger (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  amount INT NOT NULL CHECK (amount <> 0),
  reason TEXT NOT NULL,
  reference_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.6 search_cache
CREATE TABLE IF NOT EXISTS public.search_cache (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cache_key TEXT NOT NULL UNIQUE,
  niche TEXT NOT NULL,
  state TEXT,
  city TEXT,
  page INT NOT NULL DEFAULT 1 CHECK (page >= 1),
  raw_results JSONB NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.7 searches
CREATE TABLE IF NOT EXISTS public.searches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  niche TEXT NOT NULL,
  state TEXT,
  city TEXT,
  only_without_website BOOLEAN NOT NULL DEFAULT true,
  leads_delivered INT NOT NULL DEFAULT 0 CHECK (leads_delivered >= 0),
  credits_spent INT NOT NULL DEFAULT 0 CHECK (credits_spent >= 0),
  from_cache BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.8 leads
CREATE TABLE IF NOT EXISTS public.leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  search_id UUID REFERENCES public.searches (id) ON DELETE SET NULL,
  external_place_id TEXT NOT NULL,
  company_name TEXT NOT NULL,
  category TEXT,
  phone_raw TEXT,
  whatsapp_number TEXT,
  website_url TEXT,
  has_website BOOLEAN NOT NULL DEFAULT false,
  rating NUMERIC(2, 1),
  reviews_count INT DEFAULT 0,
  address TEXT,
  city TEXT,
  state TEXT,
  google_maps_url TEXT,
  opportunity_score INT,
  opportunity_reasons JSONB DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'novo',
  next_followup_at DATE,
  estimated_value_cents INT NOT NULL DEFAULT 0 CHECK (estimated_value_cents >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT leads_user_external_place_unique UNIQUE (user_id, external_place_id)
);

-- 1.9 lead_interactions
CREATE TABLE IF NOT EXISTS public.lead_interactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id UUID NOT NULL REFERENCES public.leads (id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles (id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  content TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- 1.10 system_limits (singleton id = 1)
CREATE TABLE IF NOT EXISTS public.system_limits (
  id INT PRIMARY KEY CHECK (id = 1),
  total_api_calls INT NOT NULL DEFAULT 0 CHECK (total_api_calls >= 0),
  hard_cap_total INT NOT NULL DEFAULT 2000 CHECK (hard_cap_total >= 0),
  daily_api_calls INT NOT NULL DEFAULT 0 CHECK (daily_api_calls >= 0),
  hard_cap_daily INT NOT NULL DEFAULT 80 CHECK (hard_cap_daily >= 0),
  daily_reset_date DATE NOT NULL DEFAULT CURRENT_DATE
);

-- 1.11 webhook_events
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  gateway_event_id TEXT NOT NULL UNIQUE,
  event_type TEXT,
  payload JSONB,
  processed_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============================================================================
-- 2. ÍNDICES DE PERFORMANCE
-- ============================================================================

CREATE INDEX IF NOT EXISTS idx_leads_user_status
  ON public.leads (user_id, status);

CREATE INDEX IF NOT EXISTS idx_leads_user_next_followup
  ON public.leads (user_id, next_followup_at);

CREATE INDEX IF NOT EXISTS idx_search_cache_key_expires
  ON public.search_cache (cache_key, expires_at);

CREATE INDEX IF NOT EXISTS idx_credit_ledger_user_created_at
  ON public.credit_ledger (user_id, created_at DESC);

-- Índices auxiliares para FKs e consultas frequentes com RLS
CREATE INDEX IF NOT EXISTS idx_subscriptions_user_id
  ON public.subscriptions (user_id);

CREATE INDEX IF NOT EXISTS idx_searches_user_created_at
  ON public.searches (user_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lead_interactions_lead_created_at
  ON public.lead_interactions (lead_id, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_lead_interactions_user_id
  ON public.lead_interactions (user_id);

-- ============================================================================
-- 3. DADOS INICIAIS (SEED)
-- ============================================================================

INSERT INTO public.plans (slug, name, price_cents, monthly_credits, is_active)
VALUES
  ('free', 'Grátis', 0, 5, true),
  ('pro', 'Pro', 4990, 500, true)
ON CONFLICT (slug) DO NOTHING;

INSERT INTO public.system_limits (id, total_api_calls, hard_cap_total, daily_api_calls, hard_cap_daily, daily_reset_date)
VALUES (1, 0, 2000, 0, 80, CURRENT_DATE)
ON CONFLICT (id) DO NOTHING;

-- ============================================================================
-- 4. FUNÇÕES E TRIGGERS
-- ============================================================================

-- 4.1 Atualização automática de updated_at
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_subscriptions_set_updated_at ON public.subscriptions;
CREATE TRIGGER trg_subscriptions_set_updated_at
  BEFORE UPDATE ON public.subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_credit_wallets_set_updated_at ON public.credit_wallets;
CREATE TRIGGER trg_credit_wallets_set_updated_at
  BEFORE UPDATE ON public.credit_wallets
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_leads_set_updated_at ON public.leads;
CREATE TRIGGER trg_leads_set_updated_at
  BEFORE UPDATE ON public.leads
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- 4.2 Proteção em profundidade para colunas imutáveis de profiles via cliente
CREATE OR REPLACE FUNCTION public.guard_profile_immutable_columns()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user IN ('authenticated', 'anon') THEN
    IF NEW.id IS DISTINCT FROM OLD.id
       OR NEW.email IS DISTINCT FROM OLD.email
       OR NEW.normalized_email IS DISTINCT FROM OLD.normalized_email
       OR NEW.role IS DISTINCT FROM OLD.role
       OR NEW.created_at IS DISTINCT FROM OLD.created_at THEN
      RAISE EXCEPTION 'Only full_name and avatar_url can be updated by the user'
        USING ERRCODE = '42501';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_guard_immutable_columns ON public.profiles;
CREATE TRIGGER trg_profiles_guard_immutable_columns
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.guard_profile_immutable_columns();

-- 4.3 Normalização de e-mail (anti-abuso de aliases Gmail/Googlemail)
CREATE OR REPLACE FUNCTION public.normalize_email(email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
STRICT
SET search_path = public
AS $$
DECLARE
  v_cleaned TEXT;
  v_at_pos INT;
  v_local TEXT;
  v_domain TEXT;
BEGIN
  -- Converte para minúsculas e remove espaços em branco
  v_cleaned := regexp_replace(lower(email), '\s+', '', 'g');
  v_at_pos := position('@' IN v_cleaned);

  IF v_at_pos = 0 THEN
    RETURN v_cleaned;
  END IF;

  v_local := left(v_cleaned, v_at_pos - 1);
  v_domain := substring(v_cleaned FROM v_at_pos + 1);

  -- Para domínios Gmail/Googlemail, unifica domínio, remove '+alias' e pontos
  IF v_domain IN ('gmail.com', 'googlemail.com') THEN
    v_domain := 'gmail.com';
    v_local := split_part(v_local, '+', 1);
    v_local := replace(v_local, '.', '');
  END IF;

  RETURN v_local || '@' || v_domain;
END;
$$;

-- 4.4 Onboarding automático de novo usuário em auth.users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT;
  v_normalized_email TEXT;
  v_full_name TEXT;
  v_avatar_url TEXT;
  v_free_plan_id UUID;
BEGIN
  v_email := COALESCE(NEW.email, '');

  IF btrim(v_email) = '' THEN
    RAISE EXCEPTION 'User email is required to create profile'
      USING ERRCODE = '22023';
  END IF;

  v_normalized_email := public.normalize_email(v_email);
  v_full_name := COALESCE(
    NEW.raw_user_meta_data ->> 'full_name',
    NEW.raw_user_meta_data ->> 'name'
  );
  v_avatar_url := COALESCE(
    NEW.raw_user_meta_data ->> 'avatar_url',
    NEW.raw_user_meta_data ->> 'picture'
  );

  SELECT id
    INTO v_free_plan_id
    FROM public.plans
   WHERE slug = 'free'
   LIMIT 1;

  IF v_free_plan_id IS NULL THEN
    RAISE EXCEPTION 'Default free plan (slug=free) not found in public.plans'
      USING ERRCODE = 'P0002';
  END IF;

  INSERT INTO public.profiles (id, email, normalized_email, full_name, avatar_url, role)
  VALUES (NEW.id, v_email, v_normalized_email, v_full_name, v_avatar_url, 'user');

  INSERT INTO public.subscriptions (user_id, plan_id, status)
  VALUES (NEW.id, v_free_plan_id, 'free');

  INSERT INTO public.credit_wallets (user_id, balance, monthly_quota, last_reset_at)
  VALUES (NEW.id, 5, 5, now());

  INSERT INTO public.credit_ledger (user_id, amount, reason, reference_id)
  VALUES (NEW.id, 5, 'signup_bonus', NEW.id::TEXT);

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;

-- 4.5 RPC: Verificação e incremento atômico de limites globais/diários de API
CREATE OR REPLACE FUNCTION public.check_and_increment_api_limit()
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_limits public.system_limits%ROWTYPE;
BEGIN
  -- Lock exclusivo na linha singleton (id = 1) para garantir atomicidade
  SELECT *
    INTO v_limits
    FROM public.system_limits
   WHERE id = 1
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'system_limits row (id = 1) not initialized'
      USING ERRCODE = 'P0002';
  END IF;

  -- Reseta contador diário se mudou a data
  IF v_limits.daily_reset_date < CURRENT_DATE THEN
    UPDATE public.system_limits
       SET daily_api_calls = 0,
           daily_reset_date = CURRENT_DATE
     WHERE id = 1;

    v_limits.daily_api_calls := 0;
    v_limits.daily_reset_date := CURRENT_DATE;
  END IF;

  -- Bloqueia se atingir o teto total ou diário
  IF v_limits.total_api_calls >= v_limits.hard_cap_total
     OR v_limits.daily_api_calls >= v_limits.hard_cap_daily THEN
    RETURN FALSE;
  END IF;

  -- Incrementa ambos os contadores atomicamente
  UPDATE public.system_limits
     SET total_api_calls = total_api_calls + 1,
         daily_api_calls = daily_api_calls + 1
   WHERE id = 1;

  RETURN TRUE;
END;
$$;

REVOKE ALL ON FUNCTION public.check_and_increment_api_limit() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.check_and_increment_api_limit() TO service_role;

-- 4.6 RPC: Débito atômico de créditos da carteira + registro no ledger
CREATE OR REPLACE FUNCTION public.debit_user_credits(
  p_user_id UUID,
  p_amount INT,
  p_reason TEXT,
  p_reference_id TEXT DEFAULT NULL
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_current_balance INT;
  v_new_balance INT;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'p_user_id is required'
      USING ERRCODE = '22023';
  END IF;

  IF p_amount IS NULL OR p_amount <= 0 THEN
    RAISE EXCEPTION 'p_amount must be greater than zero (received: %)', p_amount
      USING ERRCODE = '22023';
  END IF;

  IF p_reason IS NULL OR btrim(p_reason) = '' THEN
    RAISE EXCEPTION 'p_reason is required'
      USING ERRCODE = '22023';
  END IF;

  -- Lock exclusivo na carteira do usuário para evitar corrida e saldo negativo
  SELECT balance
    INTO v_current_balance
    FROM public.credit_wallets
   WHERE user_id = p_user_id
     FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Credit wallet not found for user %', p_user_id
      USING ERRCODE = 'P0002';
  END IF;

  IF v_current_balance < p_amount THEN
    RAISE EXCEPTION 'Insufficient credits for user % (balance: %, required: %)',
      p_user_id, v_current_balance, p_amount
      USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.credit_wallets
     SET balance = balance - p_amount,
         updated_at = now()
   WHERE user_id = p_user_id
     AND balance >= p_amount
  RETURNING balance INTO v_new_balance;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Insufficient credits for user %', p_user_id
      USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.credit_ledger (user_id, amount, reason, reference_id)
  VALUES (p_user_id, -p_amount, btrim(p_reason), p_reference_id);

  RETURN v_new_balance;
END;
$$;

REVOKE ALL ON FUNCTION public.debit_user_credits(UUID, INT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.debit_user_credits(UUID, INT, TEXT, TEXT) TO service_role;

-- ============================================================================
-- 5. SEGURANÇA RLS (Row Level Security) E PRIVILÉGIOS DE TABELA
-- ============================================================================

-- 5.1 Habilitar RLS em TODAS as 11 tabelas
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.subscriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_wallets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.credit_ledger ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.search_cache ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.lead_interactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.system_limits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;

-- 5.2 Privilégios mínimos explícitos (defesa em profundidade junto ao RLS)
REVOKE ALL ON public.plans FROM anon, authenticated;
GRANT SELECT ON public.plans TO anon, authenticated;

REVOKE ALL ON public.profiles FROM anon, authenticated;
GRANT SELECT, UPDATE (full_name, avatar_url) ON public.profiles TO authenticated;

REVOKE ALL ON public.subscriptions, public.credit_wallets, public.credit_ledger, public.searches
  FROM anon, authenticated;
GRANT SELECT ON public.subscriptions, public.credit_wallets, public.credit_ledger, public.searches
  TO authenticated;

REVOKE ALL ON public.leads, public.lead_interactions FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.leads, public.lead_interactions TO authenticated;

REVOKE ALL ON public.search_cache, public.system_limits, public.webhook_events
  FROM anon, authenticated;

GRANT ALL ON public.profiles, public.plans, public.subscriptions, public.credit_wallets,
  public.credit_ledger, public.search_cache, public.searches, public.leads,
  public.lead_interactions, public.system_limits, public.webhook_events
  TO service_role;

-- 5.3 Policies: plans (SELECT público apenas para planos ativos)
DROP POLICY IF EXISTS "plans_select_active_public" ON public.plans;
CREATE POLICY "plans_select_active_public"
  ON public.plans
  FOR SELECT
  TO anon, authenticated
  USING (is_active = true);

-- 5.4 Policies: profiles (SELECT e UPDATE do próprio perfil; colunas sensíveis protegidas)
DROP POLICY IF EXISTS "profiles_select_own" ON public.profiles;
CREATE POLICY "profiles_select_own"
  ON public.profiles
  FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS "profiles_update_own" ON public.profiles;
CREATE POLICY "profiles_update_own"
  ON public.profiles
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- 5.5 Policies: subscriptions (somente SELECT do próprio usuário)
DROP POLICY IF EXISTS "subscriptions_select_own" ON public.subscriptions;
CREATE POLICY "subscriptions_select_own"
  ON public.subscriptions
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 5.6 Policies: credit_wallets (somente SELECT do próprio usuário)
DROP POLICY IF EXISTS "credit_wallets_select_own" ON public.credit_wallets;
CREATE POLICY "credit_wallets_select_own"
  ON public.credit_wallets
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 5.7 Policies: credit_ledger (somente SELECT do próprio usuário)
DROP POLICY IF EXISTS "credit_ledger_select_own" ON public.credit_ledger;
CREATE POLICY "credit_ledger_select_own"
  ON public.credit_ledger
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 5.8 Policies: searches (somente SELECT do próprio usuário)
DROP POLICY IF EXISTS "searches_select_own" ON public.searches;
CREATE POLICY "searches_select_own"
  ON public.searches
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 5.9 Policies: leads (CRUD completo apenas nos próprios registros)
DROP POLICY IF EXISTS "leads_select_own" ON public.leads;
CREATE POLICY "leads_select_own"
  ON public.leads
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "leads_insert_own" ON public.leads;
CREATE POLICY "leads_insert_own"
  ON public.leads
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND (
      search_id IS NULL
      OR EXISTS (
        SELECT 1
          FROM public.searches s
         WHERE s.id = search_id
           AND s.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "leads_update_own" ON public.leads;
CREATE POLICY "leads_update_own"
  ON public.leads
  FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (
    auth.uid() = user_id
    AND (
      search_id IS NULL
      OR EXISTS (
        SELECT 1
          FROM public.searches s
         WHERE s.id = search_id
           AND s.user_id = auth.uid()
      )
    )
  );

DROP POLICY IF EXISTS "leads_delete_own" ON public.leads;
CREATE POLICY "leads_delete_own"
  ON public.leads
  FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- 5.10 Policies: lead_interactions (CRUD completo apenas nos próprios leads e registros)
DROP POLICY IF EXISTS "lead_interactions_select_own" ON public.lead_interactions;
CREATE POLICY "lead_interactions_select_own"
  ON public.lead_interactions
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
        FROM public.leads l
       WHERE l.id = lead_id
         AND l.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "lead_interactions_insert_own" ON public.lead_interactions;
CREATE POLICY "lead_interactions_insert_own"
  ON public.lead_interactions
  FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
        FROM public.leads l
       WHERE l.id = lead_id
         AND l.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "lead_interactions_update_own" ON public.lead_interactions;
CREATE POLICY "lead_interactions_update_own"
  ON public.lead_interactions
  FOR UPDATE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
        FROM public.leads l
       WHERE l.id = lead_id
         AND l.user_id = auth.uid()
    )
  )
  WITH CHECK (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
        FROM public.leads l
       WHERE l.id = lead_id
         AND l.user_id = auth.uid()
    )
  );

DROP POLICY IF EXISTS "lead_interactions_delete_own" ON public.lead_interactions;
CREATE POLICY "lead_interactions_delete_own"
  ON public.lead_interactions
  FOR DELETE
  TO authenticated
  USING (
    auth.uid() = user_id
    AND EXISTS (
      SELECT 1
        FROM public.leads l
       WHERE l.id = lead_id
         AND l.user_id = auth.uid()
    )
  );

-- 5.11 search_cache, system_limits e webhook_events:
-- RLS habilitado sem nenhuma policy pública (acesso exclusivo via service_role no backend).
