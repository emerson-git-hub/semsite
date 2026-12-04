import { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface PlanRow {
  id: string;
  slug: string;
  name: string;
  price_cents: number;
  monthly_credits: number;
  is_active: boolean;
}

interface SubscriptionRow {
  id: string;
  user_id: string;
  plan_id: string;
  status: string;
  current_period_start: string | null;
  current_period_end: string | null;
  canceled_at: string | null;
  updated_at: string;
}

interface CreditLedgerRow {
  id: string;
  amount: number;
  reason: string;
  reference_id: string | null;
  created_at: string;
}

const FREE_FEATURES = [
  '5 créditos de teste',
  'Busca de negócios sem site próprio',
  'Score de Oportunidade',
  'CRM simplificado e exportação CSV',
] as const;

const PRO_FEATURES = [
  '500 créditos por mês',
  'Renovação mensal automática',
  'Busca paginada com detecção de redes sociais',
  'CRM completo com funil e exportação CSV',
] as const;

function formatPriceCents(priceCents: number): string {
  if (priceCents <= 0) {
    return 'R$ 0';
  }
  return (priceCents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function formatDateBr(iso: string | null): string {
  if (!iso) {
    return '—';
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return '—';
  }
  return date.toLocaleDateString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

function formatDateTimeBr(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function translateLedgerReason(reason: string): string {
  const key = reason.trim().toLowerCase();
  const map: Record<string, string> = {
    signup_bonus: 'Bônus de boas-vindas',
    lead_search: 'Busca de leads',
    subscription_credit: 'Créditos do Plano Pro',
    pro_renewal: 'Renovação do Plano Pro',
    subscription_renewal: 'Renovação do Plano Pro',
    manual_adjustment: 'Ajuste de créditos',
    refund_reversal: 'Estorno de créditos',
  };

  if (map[key]) {
    return map[key];
  }

  return key
    .replace(/_/g, ' ')
    .replace(/^\w/, (char) => char.toUpperCase());
}

function getSubscriptionStatusBadge(status: string | null): {
  label: string;
  classes: string;
} {
  const normalized = (status ?? 'free').trim().toLowerCase();

  switch (normalized) {
    case 'active':
      return {
        label: 'Ativa',
        classes: 'border-emerald-200 bg-emerald-50 text-emerald-800',
      };
    case 'past_due':
      return {
        label: 'Pagamento pendente',
        classes: 'border-amber-200 bg-amber-50 text-amber-800',
      };
    case 'canceled':
    case 'cancelled':
      return {
        label: 'Cancelada',
        classes: 'border-rose-200 bg-rose-50 text-rose-800',
      };
    case 'free':
    default:
      return {
        label: 'Plano gratuito',
        classes: 'border-app-border bg-app-bg text-app-muted',
      };
  }
}

function buildCheckoutUrl(rawBaseUrl: string | undefined, email: string | undefined): string | null {
  const trimmed = rawBaseUrl?.trim() ?? '';
  if (!trimmed) {
    return null;
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return null;
  }

  if (!email) {
    return trimmed;
  }

  const separator = trimmed.includes('?') ? '&' : '?';
  return `${trimmed}${separator}email=${encodeURIComponent(email)}`;
}

function CheckIcon() {
  return (
    <svg
      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0L4.29 10.25a1 1 0 1 1 1.42-1.41l3.04 3.06 6.54-6.59a1 1 0 0 1 1.414-.02Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 shrink-0"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M15 3h6v6" />
      <path d="M10 14 21 3" />
      <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6" />
    </svg>
  );
}

export function PlanPage() {
  const { user, credits, refreshCredits } = useAuth();

  const [plans, setPlans] = useState<PlanRow[]>([]);
  const [subscription, setSubscription] = useState<SubscriptionRow | null>(null);
  const [ledger, setLedger] = useState<CreditLedgerRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);

  const loadPlanData = useCallback(async () => {
    if (!user) {
      setLoading(false);
      return;
    }

    setLoadError(null);

    try {
      const [plansRes, subRes, ledgerRes] = await Promise.all([
        supabase
          .from('plans')
          .select('id, slug, name, price_cents, monthly_credits, is_active')
          .eq('is_active', true),
        supabase
          .from('subscriptions')
          .select(
            'id, user_id, plan_id, status, current_period_start, current_period_end, canceled_at, updated_at',
          )
          .eq('user_id', user.id)
          .order('updated_at', { ascending: false })
          .limit(1)
          .maybeSingle(),
        supabase
          .from('credit_ledger')
          .select('id, amount, reason, reference_id, created_at')
          .eq('user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(20),
      ]);

      if (plansRes.error || subRes.error || ledgerRes.error) {
        setLoadError('Não foi possível carregar todas as informações do seu plano. Tente novamente.');
      }

      if (plansRes.data) {
        setPlans(plansRes.data as PlanRow[]);
      }

      if (subRes.data) {
        setSubscription(subRes.data as SubscriptionRow);
      } else if (!subRes.error) {
        setSubscription(null);
      }

      if (ledgerRes.data) {
        setLedger(ledgerRes.data as CreditLedgerRow[]);
      }
    } catch {
      setLoadError('Erro de conexão ao consultar dados do plano e extrato.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadPlanData();
  }, [loadPlanData]);

  const handleRefreshAll = async () => {
    setRefreshing(true);
    try {
      await Promise.all([refreshCredits(), loadPlanData()]);
    } finally {
      setRefreshing(false);
    }
  };

  const freePlan = useMemo(
    () => plans.find((plan) => plan.slug === 'free') ?? null,
    [plans],
  );
  const proPlan = useMemo(
    () => plans.find((plan) => plan.slug === 'pro') ?? null,
    [plans],
  );

  const currentPlan = useMemo(() => {
    if (!subscription) {
      return freePlan;
    }
    return plans.find((plan) => plan.id === subscription.plan_id) ?? freePlan;
  }, [subscription, plans, freePlan]);

  const isProActive =
    currentPlan?.slug === 'pro' && subscription?.status?.toLowerCase() === 'active';

  const displayPlanName = isProActive ? proPlan?.name ?? 'Pro' : freePlan?.name ?? 'Grátis';
  const statusBadge = getSubscriptionStatusBadge(subscription?.status ?? 'free');

  const rawCheckoutUrl =
    (import.meta.env.VITE_CAKTO_CHECKOUT_URL as string | undefined) ||
    (import.meta.env.VITE_CAKTO_CHECKOUT_PRO_URL as string | undefined);
  const checkoutUrl = buildCheckoutUrl(rawCheckoutUrl, user?.email);

  const displayBalance = credits ?? 0;

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-app-text">Meu Plano e Créditos</h1>
        <p className="text-sm text-app-muted">
          Acompanhe sua assinatura ativa, saldo de créditos e o extrato detalhado de uso.
        </p>
      </div>

      {loadError && (
        <div
          className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center"
          role="alert"
        >
          <p className="text-sm text-red-800">{loadError}</p>
          <button
            type="button"
            onClick={() => void handleRefreshAll()}
            className="inline-flex w-fit cursor-pointer items-center rounded-lg border border-red-300 bg-app-surface px-3.5 py-1.5 text-xs font-semibold text-red-800 hover:bg-red-100"
          >
            Tentar novamente
          </button>
        </div>
      )}

      {/* Account Summary Card */}
      <section className="rounded-xl border border-app-border bg-app-surface p-5 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wide text-app-muted">
                Plano atual
              </span>
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusBadge.classes}`}
              >
                {statusBadge.label}
              </span>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <p className="text-2xl font-bold tracking-tight text-app-text">{displayPlanName}</p>
              <p className="text-sm text-app-muted">
                Saldo disponível:{' '}
                <strong className="font-semibold text-app-text">
                  ⚡ {displayBalance} {displayBalance === 1 ? 'crédito' : 'créditos'}
                </strong>
              </p>
            </div>

            {isProActive && subscription?.current_period_end && (
              <p className="text-xs text-app-muted">
                Próxima renovação prevista:{' '}
                <strong className="font-semibold text-app-text">
                  {formatDateBr(subscription.current_period_end)}
                </strong>
              </p>
            )}

            {!isProActive && subscription?.status === 'past_due' && (
              <p className="text-xs font-medium text-amber-800">
                Sua assinatura está com pagamento pendente. Regularize na Cakto para reativar a
                renovação mensal de 500 créditos.
              </p>
            )}
          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={() => void handleRefreshAll()}
            className="inline-flex w-fit cursor-pointer items-center gap-2 rounded-lg border border-app-border bg-app-bg px-3.5 py-2 text-xs font-semibold text-app-text transition-colors hover:bg-app-surface disabled:cursor-not-allowed disabled:opacity-60"
          >
            {refreshing && (
              <span
                className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
                aria-hidden="true"
              />
            )}
            <span>{refreshing ? 'Atualizando...' : 'Atualizar saldo'}</span>
          </button>
        </div>
      </section>

      {/* Plan Comparison */}
      <section className="grid gap-5 md:grid-cols-2" aria-label="Comparativo de planos">
        {/* Free Plan */}
        <article className="flex flex-col justify-between rounded-xl border border-app-border bg-app-surface p-6 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-app-text">{freePlan?.name ?? 'Grátis'}</h2>
              {!isProActive && (
                <span className="rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-semibold text-app-muted">
                  Seu plano atual
                </span>
              )}
            </div>

            <p className="mt-3 text-3xl font-bold tracking-tight text-app-text">
              {formatPriceCents(freePlan?.price_cents ?? 0)}
            </p>
            <p className="mt-1 text-xs text-app-muted">Ideal para testar o motor de prospecção</p>

            <ul className="mt-5 space-y-2.5 text-sm text-app-text">
              {FREE_FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <CheckIcon />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 border-t border-app-border pt-4">
            <span className="inline-flex w-full justify-center rounded-lg border border-app-border bg-app-bg px-4 py-2.5 text-xs font-semibold text-app-muted">
              {isProActive ? 'Incluído no plano inicial' : 'Plano ativo gratuitamente'}
            </span>
          </div>
        </article>

        {/* Pro Plan */}
        <article className="flex flex-col justify-between rounded-xl border-2 border-app-accent bg-app-surface p-6 shadow-xs">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-app-text">{proPlan?.name ?? 'Pro'}</h2>
              <span className="rounded-full bg-app-accent px-2.5 py-0.5 text-xs font-semibold text-white">
                {isProActive ? 'Ativo' : 'Recomendado'}
              </span>
            </div>

            <p className="mt-3 text-3xl font-bold tracking-tight text-app-text">
              {formatPriceCents(proPlan?.price_cents ?? 4990)}
              <span className="text-sm font-normal text-app-muted">/mês</span>
            </p>
            <p className="mt-1 text-xs text-app-muted">
              Para criadores de sites que prospectam todos os meses
            </p>

            <ul className="mt-5 space-y-2.5 text-sm text-app-text">
              {PRO_FEATURES.map((feature) => (
                <li key={feature} className="flex items-start gap-2.5">
                  <CheckIcon />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="mt-6 space-y-3 border-t border-app-border pt-4">
            {isProActive ? (
              <div className="flex w-full items-center justify-center rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm font-semibold text-emerald-800">
                Plano Pro Ativo
              </div>
            ) : checkoutUrl ? (
              <>
                <a
                  href={checkoutUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-app-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-app-accent-hover"
                >
                  <span>Assinar Plano Pro — R$ 49,90/mês</span>
                  <ExternalLinkIcon />
                </a>
                {user?.email && (
                  <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs leading-relaxed text-blue-900">
                    <strong>Importante:</strong> finalize o pagamento usando o mesmo e-mail da sua
                    conta Google (<strong>{user.email}</strong>) para liberação automática dos 500
                    créditos.
                  </p>
                )}
              </>
            ) : (
              <div className="space-y-2">
                <button
                  type="button"
                  disabled
                  className="w-full cursor-not-allowed rounded-lg border border-app-border bg-app-bg px-4 py-2.5 text-sm font-semibold text-app-muted"
                >
                  Assinar Plano Pro — R$ 49,90/mês
                </button>
                <p className="text-center text-xs text-app-muted">
                  Link de pagamento em configuração
                </p>
              </div>
            )}
          </div>
        </article>
      </section>

      {/* Credit Ledger */}
      <section className="rounded-xl border border-app-border bg-app-surface shadow-xs">
        <div className="flex items-center justify-between gap-3 border-b border-app-border px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-app-text">Extrato de créditos</h2>
            <p className="text-xs text-app-muted">Últimos 20 lançamentos da sua carteira</p>
          </div>
          <span className="rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted">
            {ledger.length} {ledger.length === 1 ? 'registro' : 'registros'}
          </span>
        </div>

        {loading ? (
          <div className="flex items-center justify-center gap-2 px-6 py-10 text-xs text-app-muted">
            <span
              className="h-4 w-4 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
              aria-hidden="true"
            />
            <span>Carregando extrato de créditos...</span>
          </div>
        ) : ledger.length === 0 ? (
          <div className="px-6 py-10 text-center text-xs text-app-muted">
            Nenhuma movimentação de créditos registrada ainda.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-app-border bg-app-bg text-xs font-semibold text-app-muted">
                  <th className="px-5 py-3 sm:px-6">Data / Hora</th>
                  <th className="px-5 py-3 sm:px-6">Descrição</th>
                  <th className="px-5 py-3 text-right sm:px-6">Variação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border">
                {ledger.map((entry) => {
                  const isPositive = entry.amount > 0;
                  const formattedAmount = `${isPositive ? '+' : ''}${entry.amount}`;

                  return (
                    <tr key={entry.id} className="hover:bg-app-bg/50">
                      <td className="whitespace-nowrap px-5 py-3.5 text-xs text-app-muted sm:px-6">
                        {formatDateTimeBr(entry.created_at)}
                      </td>
                      <td className="px-5 py-3.5 text-sm font-medium text-app-text sm:px-6">
                        {translateLedgerReason(entry.reason)}
                      </td>
                      <td className="whitespace-nowrap px-5 py-3.5 text-right sm:px-6">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                            isPositive
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                              : 'border-rose-200 bg-rose-50 text-rose-800'
                          }`}
                        >
                          {formattedAmount}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
