import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

export interface LeadResult {
  id?: string;
  external_place_id: string;
  company_name: string;
  category: string | null;
  phone_raw: string | null;
  whatsapp_number: string | null;
  website_url: string | null;
  has_website: boolean;
  rating: number | null;
  reviews_count: number;
  address: string | null;
  city: string;
  state: string;
  google_maps_url: string | null;
  opportunity_score: number;
  opportunity_reasons: string[];
  status: string;
}

export interface SearchApiResponse {
  searchId: string | null;
  leads: LeadResult[];
  creditsSpent: number;
  newBalance: number;
  fromCache: boolean;
  skippedAlreadyOwned: number;
  rawCount: number;
  hasMore: boolean;
  page: number;
}

interface SearchApiError {
  error?: string;
  code?: string;
}

interface ExecutedSearchMeta {
  niche: string;
  city: string;
  state: string;
  onlyWithoutWebsite: boolean;
}

interface SearchErrorState {
  message: string;
  isOutOfCredits?: boolean;
  isUnauthorized?: boolean;
}

interface EmptyPageFeedbackParams {
  page: number;
  rawCount: number;
  skippedOwned: number;
  onlyWithoutWebsite: boolean;
  canAdvancePage: boolean;
}

const NICHE_SUGGESTIONS = [
  'Clínica odontológica',
  'Pizzaria',
  'Oficina mecânica',
  'Barbearia',
] as const;

const BRAZILIAN_STATES = [
  { uf: 'AC', name: 'Acre' },
  { uf: 'AL', name: 'Alagoas' },
  { uf: 'AM', name: 'Amazonas' },
  { uf: 'AP', name: 'Amapá' },
  { uf: 'BA', name: 'Bahia' },
  { uf: 'CE', name: 'Ceará' },
  { uf: 'DF', name: 'Distrito Federal' },
  { uf: 'ES', name: 'Espírito Santo' },
  { uf: 'GO', name: 'Goiás' },
  { uf: 'MA', name: 'Maranhão' },
  { uf: 'MG', name: 'Minas Gerais' },
  { uf: 'MS', name: 'Mato Grosso do Sul' },
  { uf: 'MT', name: 'Mato Grosso' },
  { uf: 'PA', name: 'Pará' },
  { uf: 'PB', name: 'Paraíba' },
  { uf: 'PE', name: 'Pernambuco' },
  { uf: 'PI', name: 'Piauí' },
  { uf: 'PR', name: 'Paraná' },
  { uf: 'RJ', name: 'Rio de Janeiro' },
  { uf: 'RN', name: 'Rio Grande do Norte' },
  { uf: 'RO', name: 'Rondônia' },
  { uf: 'RR', name: 'Roraima' },
  { uf: 'RS', name: 'Rio Grande do Sul' },
  { uf: 'SC', name: 'Santa Catarina' },
  { uf: 'SE', name: 'Sergipe' },
  { uf: 'SP', name: 'São Paulo' },
  { uf: 'TO', name: 'Tocantins' },
] as const;

function normalizeExternalUrl(rawUrl: string | null): string | null {
  if (!rawUrl) {
    return null;
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return null;
  }

  const candidate = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : /^[a-z][a-z0-9+.-]*:/i.test(trimmed)
      ? ''
      : `https://${trimmed}`;

  if (!candidate) {
    return null;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

function getDisplayHost(safeUrl: string): string {
  try {
    return new URL(safeUrl).hostname.replace(/^www\./i, '');
  } catch {
    return safeUrl;
  }
}

function getManualWhatsAppUrl(whatsappNumber: string | null): string | null {
  if (!whatsappNumber) {
    return null;
  }

  const digits = whatsappNumber.replace(/\D/g, '');
  if (!digits) {
    return null;
  }

  return `https://wa.me/${digits}`;
}

function formatRating(rating: number): string {
  return rating.toLocaleString('pt-BR', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

function formatReviewsCount(reviewsCount: number): string {
  const formatted = reviewsCount.toLocaleString('pt-BR');
  return reviewsCount === 1 ? `${formatted} avaliação` : `${formatted} avaliações`;
}

function formatEstablishmentsCount(count: number): string {
  return count === 1 ? '1 estabelecimento' : `${count} estabelecimentos`;
}

function buildEmptyPageFeedback({
  page,
  rawCount,
  skippedOwned,
  onlyWithoutWebsite,
  canAdvancePage,
}: EmptyPageFeedbackParams): string {
  if (rawCount <= 0) {
    return `Nenhum estabelecimento foi encontrado na Página ${page}. Tente variar o termo do nicho ou testar outra cidade ou bairro.`;
  }

  const normalizedSkipped = Math.min(Math.max(skippedOwned, 0), rawCount);
  const remainingCount = rawCount - normalizedSkipped;

  let analysis: string;
  if (normalizedSkipped >= rawCount) {
    analysis =
      rawCount === 1
        ? `Analisamos 1 estabelecimento na Página ${page}, mas ele já estava salvo no seu CRM.`
        : `Analisamos ${rawCount} estabelecimentos na Página ${page}, mas todos já estavam salvos no seu CRM.`;
  } else if (normalizedSkipped > 0) {
    const skippedPart =
      normalizedSkipped === 1
        ? '1 já estava salvo no seu CRM'
        : `${normalizedSkipped} já estavam salvos no seu CRM`;

    if (onlyWithoutWebsite) {
      const othersPart =
        remainingCount === 1
          ? 'o restante já possui site próprio'
          : 'os demais já possuem site próprio';
      analysis = `Analisamos ${formatEstablishmentsCount(rawCount)} na Página ${page}: ${skippedPart} e ${othersPart}.`;
    } else {
      analysis = `Analisamos ${formatEstablishmentsCount(rawCount)} na Página ${page}, sendo que ${skippedPart}.`;
    }
  } else if (onlyWithoutWebsite) {
    analysis =
      rawCount === 1
        ? `Analisamos 1 estabelecimento na Página ${page}, mas ele já possui site próprio.`
        : `Analisamos ${rawCount} estabelecimentos na Página ${page}, mas todos já possuem site próprio.`;
  } else {
    analysis = `Analisamos ${formatEstablishmentsCount(rawCount)} na Página ${page}, mas nenhum negócio novo foi encontrado.`;
  }

  const suggestion = canAdvancePage
    ? 'Tente avançar para a próxima página, testar outro termo do nicho ou especificar um bairro ou cidade menor.'
    : 'Tente testar outro termo do nicho ou especificar um bairro ou cidade menor.';

  return `${analysis} ${suggestion}`;
}

function buildLoadMoreEmptyNotice(params: EmptyPageFeedbackParams): string {
  if (params.rawCount <= 0) {
    return `Nenhum estabelecimento foi encontrado na Página ${params.page} — nenhum crédito foi consumido. Tente variar o termo do nicho ou testar outra cidade ou bairro.`;
  }

  const prefix = params.onlyWithoutWebsite
    ? `Nenhum negócio novo sem site encontrado na Página ${params.page} — nenhum crédito foi consumido.`
    : `Nenhum negócio novo encontrado na Página ${params.page} — nenhum crédito foi consumido.`;

  return `${prefix} ${buildEmptyPageFeedback(params)}`;
}

function getScoreBadgeClasses(score: number): string {
  if (score >= 75) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  }
  if (score >= 50) {
    return 'border-blue-200 bg-blue-50 text-blue-800';
  }
  return 'border-app-border bg-app-bg text-app-muted';
}

function StarIcon() {
  return (
    <svg className="h-3.5 w-3.5 shrink-0 text-amber-500" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.447a1 1 0 0 0-.364 1.118l1.286 3.957c.3.921-.755 1.688-1.538 1.118l-3.367-2.447a1 1 0 0 0-1.176 0l-3.367 2.447c-.783.57-1.838-.197-1.538-1.118l1.286-3.957a1 1 0 0 0-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
    </svg>
  );
}

function MapPinIcon() {
  return (
    <svg
      className="mt-0.5 h-4 w-4 shrink-0 text-app-muted"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" />
      <circle cx="12" cy="10" r="3" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0 text-app-muted"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z" />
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

export function SearchPage() {
  const { credits, refreshCredits } = useAuth();

  const [niche, setNiche] = useState('');
  const [city, setCity] = useState('');
  const [stateUf, setStateUf] = useState('');
  const [onlyWithoutWebsite, setOnlyWithoutWebsite] = useState(true);

  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [lastPageRawCount, setLastPageRawCount] = useState(0);
  const [lastPageSkippedOwned, setLastPageSkippedOwned] = useState(0);
  const [loadMoreNotice, setLoadMoreNotice] = useState<string | null>(null);
  const [errorState, setErrorState] = useState<SearchErrorState | null>(null);
  const [searchResult, setSearchResult] = useState<SearchApiResponse | null>(null);
  const [lastSearch, setLastSearch] = useState<ExecutedSearchMeta | null>(null);

  const isBusy = isSearching || isLoadingMore;
  const hasNoCredits = credits === 0;
  const isSubmitDisabled = isBusy || hasNoCredits;
  const effectiveCredits = credits ?? searchResult?.newBalance ?? 0;
  const canLoadMore =
    !isSearching && searchResult !== null && lastSearch !== null && hasMore && effectiveCredits > 0;

  const executeSearch = async (
    params: ExecutedSearchMeta,
    targetPage: number,
    mode: 'replace' | 'append',
  ) => {
    setErrorState(null);
    setLoadMoreNotice(null);

    if (mode === 'replace') {
      setIsSearching(true);
      setHasMore(false);
      setLastPageRawCount(0);
      setLastPageSkippedOwned(0);
    } else {
      setIsLoadingMore(true);
    }

    try {
      const { data: sessionData, error: sessionError } = await supabase.auth.getSession();
      const accessToken = sessionData.session?.access_token;

      if (sessionError || !accessToken) {
        setErrorState({
          message: 'Sua sessão expirou. Faça login novamente para continuar buscando leads.',
          isUnauthorized: true,
        });
        return;
      }

      const response = await fetch('/api/search', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          niche: params.niche,
          city: params.city,
          state: params.state,
          onlyWithoutWebsite: params.onlyWithoutWebsite,
          page: targetPage,
        }),
      });

      let payload: unknown = null;
      try {
        payload = await response.json();
      } catch {
        payload = null;
      }

      if (!response.ok) {
        const apiError = (payload ?? {}) as SearchApiError;

        if (response.status === 402) {
          await refreshCredits();
          setErrorState({
            message:
              apiError.error ||
              'Seus créditos acabaram. Faça upgrade para o Plano Pro para liberar 500 leads.',
            isOutOfCredits: true,
          });
          return;
        }

        if (response.status === 401) {
          setErrorState({
            message:
              apiError.error ||
              'Sua sessão expirou ou é inválida. Faça login novamente para continuar.',
            isUnauthorized: true,
          });
          return;
        }

        if (response.status === 503) {
          setErrorState({
            message:
              apiError.error ||
              'O limite mensal de consultas do motor de busca foi atingido temporariamente. Tente novamente mais tarde.',
          });
          return;
        }

        setErrorState({
          message:
            apiError.error ||
            'Não foi possível concluir a busca neste momento. Tente novamente em instantes.',
        });
        return;
      }

      const result = payload as SearchApiResponse;
      const rawCount = result.rawCount ?? 0;
      const skippedOwned = result.skippedAlreadyOwned ?? 0;
      const nextHasMore = Boolean(result.hasMore);
      const resolvedPage =
        typeof result.page === 'number' && result.page > 0 ? result.page : targetPage;

      setHasMore(nextHasMore);
      setLastPageRawCount(rawCount);
      setLastPageSkippedOwned(skippedOwned);

      if (mode === 'replace') {
        setSearchResult({
          ...result,
          rawCount,
          hasMore: nextHasMore,
          page: resolvedPage,
        });
        setLastSearch(params);
        setCurrentPage(resolvedPage);
      } else {
        setSearchResult((prev) => {
          if (!prev) {
            return {
              ...result,
              rawCount,
              hasMore: nextHasMore,
              page: resolvedPage,
            };
          }

          const existingKeys = new Set(
            prev.leads.map((item) => item.id ?? item.external_place_id),
          );
          const uniqueIncoming = result.leads.filter(
            (item) => !existingKeys.has(item.id ?? item.external_place_id),
          );

          return {
            searchId: result.searchId ?? prev.searchId,
            leads: [...prev.leads, ...uniqueIncoming],
            creditsSpent: prev.creditsSpent + result.creditsSpent,
            newBalance: result.newBalance,
            fromCache: result.fromCache,
            skippedAlreadyOwned: prev.skippedAlreadyOwned + skippedOwned,
            rawCount,
            hasMore: nextHasMore,
            page: resolvedPage,
          };
        });
        setCurrentPage(resolvedPage);

        if (result.leads.length === 0) {
          const remainingCredits = credits ?? result.newBalance ?? 0;
          setLoadMoreNotice(
            buildLoadMoreEmptyNotice({
              page: resolvedPage,
              rawCount,
              skippedOwned,
              onlyWithoutWebsite: params.onlyWithoutWebsite,
              canAdvancePage: nextHasMore && remainingCredits > 0,
            }),
          );
        }
      }

      await refreshCredits();
    } catch {
      setErrorState({
        message:
          'Erro de conexão ao consultar o motor de busca. Verifique sua internet e tente novamente.',
      });
    } finally {
      if (mode === 'replace') {
        setIsSearching(false);
      } else {
        setIsLoadingMore(false);
      }
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setErrorState(null);
    setLoadMoreNotice(null);

    if (hasNoCredits) {
      setErrorState({
        message: 'Seus créditos acabaram. Faça upgrade para o Plano Pro para continuar buscando leads.',
        isOutOfCredits: true,
      });
      return;
    }

    const trimmedNiche = niche.trim();
    const trimmedCity = city.trim();
    const selectedState = stateUf.trim().toUpperCase();

    if (!trimmedNiche || !trimmedCity || !selectedState) {
      setErrorState({
        message: 'Preencha o nicho, a cidade e selecione a UF antes de realizar a busca.',
      });
      return;
    }

    setCurrentPage(1);

    await executeSearch(
      {
        niche: trimmedNiche,
        city: trimmedCity,
        state: selectedState,
        onlyWithoutWebsite,
      },
      1,
      'replace',
    );
  };

  const handleLoadMore = async () => {
    if (!lastSearch || isBusy || !hasMore || effectiveCredits <= 0) {
      return;
    }

    const nextPage = currentPage + 1;
    await executeSearch(lastSearch, nextPage, 'append');
  };

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-app-text">
          Buscar negócios sem site
        </h1>
        <p className="text-sm text-app-muted">
          Encontre empresas locais por nicho e cidade, salve automaticamente no seu CRM e entre em
          contato de forma 100% manual.
        </p>
      </div>

      {hasNoCredits && (
        <section
          className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-5 py-4 sm:flex-row sm:items-center"
          role="status"
          aria-live="polite"
        >
          <div className="space-y-0.5">
            <p className="text-sm font-semibold text-amber-950">Seus créditos acabaram</p>
            <p className="text-xs leading-relaxed text-amber-900">
              Você utilizou todos os créditos disponíveis. Faça upgrade para o Plano Pro e libere
              até 500 novos leads para sua prospecção.
            </p>
          </div>
          <Link
            to="/plano"
            className="inline-flex shrink-0 items-center justify-center rounded-lg bg-app-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-app-accent-hover"
          >
            Fazer upgrade para o Pro
          </Link>
        </section>
      )}

      <section className="rounded-xl border border-app-border bg-app-surface p-5 shadow-xs sm:p-6">
        <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
          <div className="grid gap-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <label htmlFor="search-niche" className="block text-xs font-semibold text-app-text">
                Nicho / Categoria
              </label>
              <input
                id="search-niche"
                name="niche"
                type="text"
                value={niche}
                onChange={(event) => setNiche(event.target.value)}
                placeholder="Ex.: Clínica odontológica"
                disabled={isBusy}
                required
                className="mt-1.5 w-full rounded-lg border border-app-border bg-app-bg px-3.5 py-2.5 text-sm text-app-text placeholder:text-app-muted/70 focus:border-app-accent focus:bg-app-surface focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div className="md:col-span-4">
              <label htmlFor="search-city" className="block text-xs font-semibold text-app-text">
                Cidade
              </label>
              <input
                id="search-city"
                name="city"
                type="text"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="Ex.: Curitiba"
                disabled={isBusy}
                required
                className="mt-1.5 w-full rounded-lg border border-app-border bg-app-bg px-3.5 py-2.5 text-sm text-app-text placeholder:text-app-muted/70 focus:border-app-accent focus:bg-app-surface focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              />
            </div>

            <div className="md:col-span-3">
              <label htmlFor="search-state" className="block text-xs font-semibold text-app-text">
                UF
              </label>
              <select
                id="search-state"
                name="state"
                value={stateUf}
                onChange={(event) => setStateUf(event.target.value)}
                disabled={isBusy}
                required
                className="mt-1.5 w-full rounded-lg border border-app-border bg-app-bg px-3 py-2.5 text-sm text-app-text focus:border-app-accent focus:bg-app-surface focus:outline-none disabled:cursor-not-allowed disabled:opacity-60"
              >
                <option value="">Selecione a UF</option>
                {BRAZILIAN_STATES.map((item) => (
                  <option key={item.uf} value={item.uf}>
                    {item.uf} — {item.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-app-muted">Sugestões rápidas:</span>
            {NICHE_SUGGESTIONS.map((suggestion) => {
              const isSelected = niche.trim().toLowerCase() === suggestion.toLowerCase();
              return (
                <button
                  key={suggestion}
                  type="button"
                  disabled={isBusy}
                  onClick={() => setNiche(suggestion)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    isSelected
                      ? 'border-app-accent bg-blue-50 text-app-accent'
                      : 'border-app-border bg-app-bg text-app-muted hover:border-app-text/40 hover:text-app-text'
                  }`}
                >
                  {suggestion}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col justify-between gap-4 border-t border-app-border pt-4 sm:flex-row sm:items-center">
            <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
              <input
                type="checkbox"
                checked={onlyWithoutWebsite}
                onChange={(event) => setOnlyWithoutWebsite(event.target.checked)}
                disabled={isBusy}
                className="h-4 w-4 rounded border-app-border accent-app-accent"
              />
              <span className="text-sm font-medium text-app-text">Apenas negócios sem site</span>
            </label>

            <button
              type="submit"
              disabled={isSubmitDisabled}
              className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                isSubmitDisabled
                  ? 'cursor-not-allowed border border-app-border bg-app-bg text-app-muted'
                  : 'cursor-pointer bg-app-accent text-white hover:bg-app-accent-hover'
              }`}
            >
              {isSearching && (
                <span
                  className="h-4 w-4 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
                  aria-hidden="true"
                />
              )}
              <span>{isSearching ? 'Buscando leads...' : 'Buscar leads'}</span>
            </button>
          </div>
        </form>
      </section>

      {errorState && (
        <section
          className="flex flex-col justify-between gap-3 rounded-xl border border-red-200 bg-red-50 px-5 py-4 sm:flex-row sm:items-center"
          role="alert"
        >
          <p className="text-sm leading-relaxed text-red-800">{errorState.message}</p>
          {errorState.isOutOfCredits && (
            <Link
              to="/plano"
              className="inline-flex shrink-0 items-center justify-center rounded-lg bg-app-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-app-accent-hover"
            >
              Fazer upgrade para o Pro
            </Link>
          )}
          {errorState.isUnauthorized && (
            <Link
              to="/login"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-red-300 bg-app-surface px-4 py-2 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100"
            >
              Ir para login
            </Link>
          )}
        </section>
      )}

      {isSearching && (
        <section
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-app-border bg-app-surface px-6 py-12 text-center"
          role="status"
          aria-live="polite"
        >
          <span
            className="h-6 w-6 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
            aria-hidden="true"
          />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-app-text">Buscando negócios locais...</p>
            <p className="text-xs text-app-muted">
              Filtrando empresas, removendo duplicados já salvos no seu CRM e calculando o Score de
              Oportunidade.
            </p>
          </div>
        </section>
      )}

      {!isSearching && searchResult && searchResult.leads.length === 0 && (
        <section className="space-y-3 rounded-xl border border-dashed border-app-border bg-app-surface p-8 text-center">
          {(searchResult.fromCache || currentPage > 1) && (
            <div className="flex flex-wrap items-center justify-center gap-2">
              {searchResult.fromCache && (
                <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted">
                  Resultado em cache
                </span>
              )}
              {currentPage > 1 && (
                <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted">
                  Páginas 1–{currentPage} analisadas
                </span>
              )}
            </div>
          )}

          <p className="text-sm font-semibold text-app-text">
            {lastSearch?.onlyWithoutWebsite !== false
              ? 'Nenhum negócio novo sem site encontrado para essa busca — nenhum crédito foi consumido'
              : 'Nenhum negócio novo encontrado para essa busca — nenhum crédito foi consumido'}
          </p>

          <p className="mx-auto max-w-xl text-xs leading-relaxed text-app-muted">
            {buildEmptyPageFeedback({
              page: currentPage,
              rawCount: lastPageRawCount,
              skippedOwned: lastPageSkippedOwned,
              onlyWithoutWebsite: lastSearch?.onlyWithoutWebsite !== false,
              canAdvancePage: canLoadMore,
            })}
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            {searchResult.skippedAlreadyOwned > 0 && (
              <Link
                to="/crm"
                className="inline-flex items-center rounded-lg border border-app-border bg-app-bg px-4 py-2 text-xs font-semibold text-app-text transition-colors hover:bg-app-surface"
              >
                Ver leads no CRM
              </Link>
            )}

            {canLoadMore && (
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={() => void handleLoadMore()}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
                  isLoadingMore
                    ? 'cursor-not-allowed border border-app-border bg-app-bg text-app-muted'
                    : 'cursor-pointer border border-app-border bg-app-surface text-app-text hover:bg-app-bg'
                }`}
              >
                {isLoadingMore && (
                  <span
                    className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isLoadingMore
                    ? `Buscando página ${currentPage + 1}...`
                    : `Buscar mais resultados (Página ${currentPage + 1})`}
                </span>
              </button>
            )}
          </div>
        </section>
      )}

      {!isSearching && searchResult && searchResult.leads.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-5 py-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-sm font-semibold text-app-text">
                  {searchResult.leads.length === 1
                    ? '1 novo lead encontrado e salvo automaticamente no CRM'
                    : `${searchResult.leads.length} novos leads encontrados e salvos automaticamente no CRM`}
                </p>
                {searchResult.fromCache && (
                  <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted">
                    Resultado em cache
                  </span>
                )}
                {currentPage > 1 && (
                  <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted">
                    Páginas 1–{currentPage}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-app-muted">
                <span>
                  Créditos gastos:{' '}
                  <strong className="font-semibold text-app-text">
                    {searchResult.creditsSpent}
                  </strong>
                </span>
                <span aria-hidden="true">·</span>
                <span>
                  Saldo atual:{' '}
                  <strong className="font-semibold text-app-text">
                    {searchResult.newBalance}{' '}
                    {searchResult.newBalance === 1 ? 'crédito' : 'créditos'}
                  </strong>
                </span>
                {searchResult.skippedAlreadyOwned > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>
                      {searchResult.skippedAlreadyOwned}{' '}
                      {searchResult.skippedAlreadyOwned === 1
                        ? 'já estava no seu CRM'
                        : 'já estavam no seu CRM'}
                    </span>
                  </>
                )}
              </div>
            </div>

            <Link
              to="/crm"
              className="inline-flex shrink-0 items-center justify-center rounded-lg border border-app-border bg-app-bg px-3.5 py-2 text-xs font-semibold text-app-text transition-colors hover:bg-app-surface"
            >
              Ver no CRM
            </Link>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            {searchResult.leads.map((lead) => {
              const safeWebsiteUrl = lead.website_url
                ? normalizeExternalUrl(lead.website_url)
                : null;
              const safeMapsUrl = normalizeExternalUrl(lead.google_maps_url);
              const whatsappUrl = getManualWhatsAppUrl(lead.whatsapp_number);
              const addressText =
                lead.address?.trim() || `${lead.city}${lead.state ? ` - ${lead.state}` : ''}`;

              return (
                <article
                  key={lead.id ?? lead.external_place_id}
                  className="flex flex-col justify-between gap-4 rounded-xl border border-app-border bg-app-surface p-5 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-0.5">
                        <h2 className="text-base font-semibold leading-snug text-app-text">
                          {lead.company_name}
                        </h2>
                        {lead.category && (
                          <p className="text-xs font-medium text-app-muted">{lead.category}</p>
                        )}
                      </div>

                      <div
                        className={`inline-flex shrink-0 flex-col items-end rounded-lg border px-2.5 py-1 text-right ${getScoreBadgeClasses(
                          lead.opportunity_score,
                        )}`}
                        title="Score de Oportunidade"
                      >
                        <span className="text-[10px] font-medium uppercase tracking-wide opacity-80">
                          Score
                        </span>
                        <span className="text-sm font-bold leading-tight">
                          {lead.opportunity_score}/100
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {!lead.has_website ? (
                        <>
                          <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                            Sem site próprio
                          </span>
                          {safeWebsiteUrl && (
                            <a
                              href={safeWebsiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex max-w-full items-center gap-1 rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted transition-colors hover:border-app-text/40 hover:text-app-text"
                            >
                              <span className="truncate">Ver perfil/link externo</span>
                              <ExternalLinkIcon />
                            </a>
                          )}
                        </>
                      ) : safeWebsiteUrl ? (
                        <a
                          href={safeWebsiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex max-w-full items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-100"
                        >
                          <span className="truncate">{getDisplayHost(safeWebsiteUrl)}</span>
                          <ExternalLinkIcon />
                        </a>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted">
                          Possui site
                        </span>
                      )}

                      {lead.rating !== null ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs text-app-text">
                          <StarIcon />
                          <strong className="font-semibold">{formatRating(lead.rating)}</strong>
                          <span className="text-app-muted">
                            ({formatReviewsCount(lead.reviews_count)})
                          </span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs text-app-muted">
                          Sem avaliação
                        </span>
                      )}
                    </div>

                    {lead.opportunity_reasons.length > 0 && (
                      <div className="space-y-1.5">
                        <p className="text-[11px] font-semibold uppercase tracking-wide text-app-muted">
                          Motivos da oportunidade
                        </p>
                        <ul className="flex flex-wrap gap-1.5">
                          {lead.opportunity_reasons.map((reason) => (
                            <li
                              key={reason}
                              className="rounded-md border border-app-border bg-app-bg px-2 py-0.5 text-xs text-app-muted"
                            >
                              {reason}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="space-y-1.5 text-xs text-app-muted">
                      <p className="flex items-start gap-2">
                        <MapPinIcon />
                        <span className="leading-relaxed text-app-text">{addressText}</span>
                      </p>
                      <p className="flex items-center gap-2">
                        <PhoneIcon />
                        <span className={lead.phone_raw ? 'font-medium text-app-text' : ''}>
                          {lead.phone_raw || 'Telefone não informado'}
                        </span>
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-app-border pt-3.5">
                    {safeMapsUrl ? (
                      <a
                        href={safeMapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3 py-1.5 text-xs font-semibold text-app-text transition-colors hover:bg-app-bg"
                      >
                        <span>Abrir no Maps</span>
                        <ExternalLinkIcon />
                      </a>
                    ) : (
                      <span className="inline-flex cursor-not-allowed items-center rounded-lg border border-app-border bg-app-bg px-3 py-1.5 text-xs font-medium text-app-muted">
                        Maps indisponível
                      </span>
                    )}

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                      >
                        <span>WhatsApp (manual)</span>
                        <ExternalLinkIcon />
                      </a>
                    )}

                    <Link
                      to="/crm"
                      className="ml-auto inline-flex items-center rounded-lg border border-app-border bg-app-bg px-3 py-1.5 text-xs font-semibold text-app-text transition-colors hover:bg-app-surface"
                    >
                      Ver no CRM
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>

          {loadMoreNotice && (
            <div
              className="rounded-xl border border-app-border bg-app-surface px-4 py-3 text-center text-xs font-medium text-app-muted"
              role="status"
              aria-live="polite"
            >
              {loadMoreNotice}
            </div>
          )}

          {canLoadMore && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                disabled={isLoadingMore}
                onClick={() => void handleLoadMore()}
                className={`inline-flex items-center justify-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold transition-colors ${
                  isLoadingMore
                    ? 'cursor-not-allowed border border-app-border bg-app-bg text-app-muted'
                    : 'cursor-pointer border border-app-border bg-app-surface text-app-text shadow-xs hover:bg-app-bg'
                }`}
              >
                {isLoadingMore && (
                  <span
                    className="h-4 w-4 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
                    aria-hidden="true"
                  />
                )}
                <span>
                  {isLoadingMore
                    ? `Buscando página ${currentPage + 1}...`
                    : `Buscar mais resultados (Página ${currentPage + 1})`}
                </span>
              </button>
            </div>
          )}
        </section>
      )}

      {!isSearching && !searchResult && !errorState && (
        <section className="rounded-xl border border-dashed border-app-border bg-app-surface p-10 text-center">
          <p className="text-sm font-semibold text-app-text">Nenhuma busca realizada ainda</p>
          <p className="mx-auto mt-1.5 max-w-lg text-xs leading-relaxed text-app-muted">
            Informe o nicho, a cidade e a UF acima para encontrar negócios locais com potencial de
            criação de site. Cada novo lead único consome 1 crédito e é salvo automaticamente no seu
            CRM.
          </p>
        </section>
      )}
    </div>
  );
}
