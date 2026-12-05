import { createClient } from '@supabase/supabase-js';

interface Env {
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  SERPER_API_KEY?: string;
}

interface SearchRequestBody {
  niche?: unknown;
  city?: unknown;
  state?: unknown;
  onlyWithoutWebsite?: unknown;
  page?: unknown;
}

interface SerperPlace {
  title?: unknown;
  address?: unknown;
  category?: unknown;
  type?: unknown;
  phoneNumber?: unknown;
  phone?: unknown;
  website?: unknown;
  rating?: unknown;
  ratingCount?: unknown;
  reviewsCount?: unknown;
  reviews?: unknown;
  cid?: unknown;
  placeId?: unknown;
}

interface ProcessedLeadCandidate {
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
}

interface LeadResult extends ProcessedLeadCandidate {
  id: string;
  status: string;
}

interface SearchSuccessResponse {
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

interface ErrorResponse {
  error: string;
  code?: string;
}

const SERPER_PLACES_URL = 'https://google.serper.dev/places';
const CACHE_TTL_MS = 21 * 24 * 60 * 60 * 1000;
const MAX_LEADS_PER_SEARCH = 20;
const MAX_PAGINATION_PAGE = 5;

const EXTERNAL_NON_OWNED_DOMAINS = [
  // Redes sociais
  'instagram.com',
  'facebook.com',
  'fb.com',
  'tiktok.com',
  'youtube.com',
  'youtu.be',
  // Agregadores e encurtadores
  'linktr.ee',
  'linktree.com',
  'bio.site',
  'beacons.ai',
  'bit.ly',
  'tinyurl.com',
  'canva.site',
  'sites.google.com',
  // WhatsApp
  'wa.me',
  'whatsapp.com',
  // Cardápios e delivery terceirizados
  'ifood.com.br',
  'anota.ai',
  'goomer.app',
  'cardapioweb.com',
  'menudino.com',
  'ola.click',
] as const;

const VALID_BR_STATES = new Set<string>([
  'AC',
  'AL',
  'AP',
  'AM',
  'BA',
  'CE',
  'DF',
  'ES',
  'GO',
  'MA',
  'MT',
  'MS',
  'MG',
  'PA',
  'PB',
  'PR',
  'PE',
  'PI',
  'RJ',
  'RN',
  'RS',
  'RO',
  'RR',
  'SC',
  'SP',
  'SE',
  'TO',
]);

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
} as const;

function jsonResponse(
  payload: SearchSuccessResponse | ErrorResponse,
  status: number,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/\s+/g, ' ');
}

function readTrimmedString(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function readIdentifier(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function buildFallbackPlaceId(
  companyName: string,
  address: string | null,
  city: string,
  state: string,
): string {
  const base = `${companyName}|${address || `${city}-${state}`}`;
  const slug = normalizeText(base)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return slug || normalizeText(base) || 'place';
}

function formatWhatsAppNumber(phoneRaw: string | null): string | null {
  if (!phoneRaw) {
    return null;
  }

  const digits = phoneRaw.replace(/\D/g, '');

  if (digits.length === 10 || digits.length === 11) {
    return `55${digits}`;
  }

  if (
    (digits.length === 12 || digits.length === 13) &&
    digits.startsWith('55')
  ) {
    return digits;
  }

  return null;
}

function parseRating(value: unknown): number | null {
  const numeric =
    typeof value === 'number'
      ? value
      : typeof value === 'string' && value.trim().length > 0
        ? Number(value.trim().replace(',', '.'))
        : Number.NaN;

  if (!Number.isFinite(numeric)) {
    return null;
  }

  const clamped = Math.min(9.9, Math.max(0, numeric));
  return Math.round(clamped * 10) / 10;
}

function parseReviewsCount(place: SerperPlace): number {
  const raw = place.ratingCount ?? place.reviewsCount ?? place.reviews;
  const numeric =
    typeof raw === 'number'
      ? raw
      : typeof raw === 'string' && raw.trim().length > 0
        ? Number(raw.replace(/\D/g, ''))
        : Number.NaN;

  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }

  return Math.floor(numeric);
}

function buildGoogleMapsUrl(
  cid: string | null,
  placeId: string | null,
  companyName: string,
  address: string | null,
  city: string,
  state: string,
): string {
  if (cid) {
    return `https://www.google.com/maps?cid=${encodeURIComponent(cid)}`;
  }

  if (placeId) {
    return `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`;
  }

  const query = `${companyName} ${address || `${city}, ${state}`}`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

interface WebsiteEvaluation {
  websiteUrl: string | null;
  hasWebsite: boolean;
  isExternalLinkOnly: boolean;
}

function extractNormalizedHostname(rawUrl: string): string | null {
  const candidate = /^https?:\/\//i.test(rawUrl)
    ? rawUrl
    : /^[a-z][a-z0-9+.-]*:/i.test(rawUrl)
      ? ''
      : `https://${rawUrl}`;

  if (!candidate) {
    return null;
  }

  try {
    return new URL(candidate).hostname.toLowerCase().replace(/\.$/, '');
  } catch {
    return null;
  }
}

function isNonOwnedWebsiteDomain(hostname: string): boolean {
  return EXTERNAL_NON_OWNED_DOMAINS.some(
    (domain) => hostname === domain || hostname.endsWith(`.${domain}`),
  );
}

function evaluateWebsite(rawWebsite: unknown): WebsiteEvaluation {
  const websiteUrl = readTrimmedString(rawWebsite);

  if (!websiteUrl) {
    return {
      websiteUrl: null,
      hasWebsite: false,
      isExternalLinkOnly: false,
    };
  }

  const hostname = extractNormalizedHostname(websiteUrl);

  if (hostname && isNonOwnedWebsiteDomain(hostname)) {
    return {
      websiteUrl,
      hasWebsite: false,
      isExternalLinkOnly: true,
    };
  }

  return {
    websiteUrl,
    hasWebsite: true,
    isExternalLinkOnly: false,
  };
}

function calculateOpportunityScore(params: {
  hasWebsite: boolean;
  isExternalLinkOnly: boolean;
  phoneRaw: string | null;
  rating: number | null;
  reviewsCount: number;
  address: string | null;
}): { score: number; reasons: string[] } {
  let score = 0;
  const reasons: string[] = [];

  if (!params.hasWebsite) {
    score += 40;
    reasons.push(
      params.isExternalLinkOnly
        ? 'Usa apenas rede social / link externo'
        : 'Sem site próprio',
    );
  }

  if (Boolean(params.phoneRaw)) {
    score += 20;
    reasons.push('Telefone informado');
  }

  if (params.rating !== null && params.rating >= 4.0) {
    score += 15;
    reasons.push('Nota 4.0 ou superior');
  }

  if (params.reviewsCount >= 20) {
    score += 15;
    reasons.push('20 ou mais avaliações');
  }

  if (Boolean(params.address && params.address.trim().length > 0)) {
    score += 10;
    reasons.push('Endereço completo');
  }

  return { score, reasons };
}

function extractSerperPlaces(rawResults: unknown): SerperPlace[] {
  if (
    typeof rawResults !== 'object' ||
    rawResults === null ||
    Array.isArray(rawResults)
  ) {
    return [];
  }

  const places = (rawResults as { places?: unknown }).places;
  if (!Array.isArray(places)) {
    return [];
  }

  return places.filter(
    (item): item is SerperPlace =>
      typeof item === 'object' && item !== null && !Array.isArray(item),
  );
}

function normalizeLeadResultRow(row: Record<string, unknown>): LeadResult {
  const rawReasons = row.opportunity_reasons;
  const opportunityReasons = Array.isArray(rawReasons)
    ? rawReasons.filter((item): item is string => typeof item === 'string')
    : [];

  return {
    id: String(row.id ?? ''),
    external_place_id: String(row.external_place_id ?? ''),
    company_name: String(row.company_name ?? ''),
    category: readTrimmedString(row.category),
    phone_raw: readTrimmedString(row.phone_raw),
    whatsapp_number: readTrimmedString(row.whatsapp_number),
    website_url: readTrimmedString(row.website_url),
    has_website: Boolean(row.has_website),
    rating: parseRating(row.rating),
    reviews_count:
      typeof row.reviews_count === 'number' && Number.isFinite(row.reviews_count)
        ? row.reviews_count
        : 0,
    address: readTrimmedString(row.address),
    city: String(row.city ?? ''),
    state: String(row.state ?? ''),
    google_maps_url: readTrimmedString(row.google_maps_url),
    opportunity_score:
      typeof row.opportunity_score === 'number' &&
      Number.isFinite(row.opportunity_score)
        ? row.opportunity_score
        : 0,
    opportunity_reasons: opportunityReasons,
    status: String(row.status ?? 'novo'),
  };
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  // 1. Autenticação obrigatória via Bearer token
  const authHeader = request.headers.get('Authorization')?.trim() ?? '';
  const bearerMatch = /^Bearer\s+([^\s]+)$/i.exec(authHeader);

  if (!bearerMatch) {
    return jsonResponse({ error: 'Autenticação necessária.' }, 401);
  }

  const accessToken = bearerMatch[1];

  const supabaseUrl = env.VITE_SUPABASE_URL?.trim();
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { error: 'Configuração de servidor indisponível.' },
      500,
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  const { data: authData, error: authError } =
    await supabaseAdmin.auth.getUser(accessToken);

  if (authError || !authData?.user) {
    return jsonResponse(
      { error: 'Sessão inválida ou expirada. Faça login novamente.' },
      401,
    );
  }

  const user = authData.user;

  // 2. Validação do payload
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ error: 'Corpo da requisição JSON inválido.' }, 400);
  }

  if (
    typeof rawBody !== 'object' ||
    rawBody === null ||
    Array.isArray(rawBody)
  ) {
    return jsonResponse({ error: 'Payload da busca inválido.' }, 400);
  }

  const body = rawBody as SearchRequestBody;

  const niche = readTrimmedString(body.niche);
  if (!niche) {
    return jsonResponse(
      { error: 'Informe o nicho ou categoria para realizar a busca.' },
      400,
    );
  }

  const city = readTrimmedString(body.city);
  if (!city) {
    return jsonResponse(
      { error: 'Informe a cidade para realizar a busca.' },
      400,
    );
  }

  const stateInput = readTrimmedString(body.state)?.toUpperCase() ?? '';
  if (!VALID_BR_STATES.has(stateInput)) {
    return jsonResponse(
      { error: 'Informe uma UF brasileira válida (2 letras maiúsculas).' },
      400,
    );
  }
  const state = stateInput;

  let onlyWithoutWebsite = true;
  if (body.onlyWithoutWebsite !== undefined) {
    if (typeof body.onlyWithoutWebsite !== 'boolean') {
      return jsonResponse(
        { error: 'O campo "onlyWithoutWebsite" deve ser booleano.' },
        400,
      );
    }
    onlyWithoutWebsite = body.onlyWithoutWebsite;
  }

  let page = 1;
  if (body.page !== undefined) {
    if (
      typeof body.page !== 'number' ||
      !Number.isInteger(body.page) ||
      body.page < 1 ||
      body.page > 10
    ) {
      return jsonResponse(
        { error: 'O campo "page" deve ser um inteiro entre 1 e 10.' },
        400,
      );
    }
    page = body.page;
  }

  // 3. Verificação de saldo de créditos
  const { data: wallet, error: walletError } = await supabaseAdmin
    .from('credit_wallets')
    .select('balance')
    .eq('user_id', user.id)
    .maybeSingle();

  if (walletError) {
    return jsonResponse(
      { error: 'Não foi possível consultar seu saldo de créditos no momento.' },
      500,
    );
  }

  const userBalance = typeof wallet?.balance === 'number' ? wallet.balance : 0;

  if (!wallet || userBalance <= 0) {
    return jsonResponse(
      {
        error:
          'Seu saldo de créditos acabou. Faça upgrade para o plano Pro para continuar prospectando.',
        code: 'INSUFFICIENT_CREDITS',
      },
      402,
    );
  }

  // 4. Consulta ao cache de 21 dias (search_cache)
  const cacheKey = `${normalizeText(niche)}|${normalizeText(city)}|${normalizeText(state)}|${page}`;
  const nowIso = new Date().toISOString();

  const { data: cachedEntry, error: cacheSelectError } = await supabaseAdmin
    .from('search_cache')
    .select('raw_results')
    .eq('cache_key', cacheKey)
    .gt('expires_at', nowIso)
    .maybeSingle();

  if (cacheSelectError) {
    return jsonResponse(
      { error: 'Não foi possível consultar o cache de buscas no momento.' },
      500,
    );
  }

  let fromCache = false;
  let rawResults: unknown;

  if (cachedEntry && cachedEntry.raw_results !== null && cachedEntry.raw_results !== undefined) {
    fromCache = true;
    rawResults = cachedEntry.raw_results;
  } else {
    const serperApiKey = env.SERPER_API_KEY?.trim();
    if (!serperApiKey) {
      return jsonResponse(
        { error: 'Serviço de busca local indisponível no servidor.' },
        500,
      );
    }

    const { data: apiLimitAllowed, error: apiLimitError } =
      await supabaseAdmin.rpc('check_and_increment_api_limit');

    if (apiLimitError) {
      return jsonResponse(
        { error: 'Não foi possível verificar o limite de consultas do sistema.' },
        500,
      );
    }

    if (apiLimitAllowed !== true) {
      return jsonResponse(
        {
          error:
            'Limite temporário de consultas do sistema atingido. Tente novamente amanhã.',
        },
        503,
      );
    }

    let serperResponse: Response;
    try {
      serperResponse = await fetch(SERPER_PLACES_URL, {
        method: 'POST',
        headers: {
          'X-API-KEY': serperApiKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          q: `${niche} em ${city}, ${state}, Brasil`,
          gl: 'br',
          hl: 'pt-br',
          page,
        }),
      });
    } catch {
      return jsonResponse(
        {
          error:
            'Não foi possível consultar a busca local no momento. Tente novamente.',
        },
        502,
      );
    }

    if (!serperResponse.ok) {
      return jsonResponse(
        {
          error:
            'Não foi possível consultar a busca local no momento. Tente novamente.',
        },
        502,
      );
    }

    try {
      rawResults = await serperResponse.json();
    } catch {
      return jsonResponse(
        {
          error:
            'Não foi possível consultar a busca local no momento. Tente novamente.',
        },
        502,
      );
    }

    const expiresAt = new Date(Date.now() + CACHE_TTL_MS).toISOString();
    const { error: cacheUpsertError } = await supabaseAdmin
      .from('search_cache')
      .upsert(
        {
          cache_key: cacheKey,
          niche,
          state,
          city,
          page,
          raw_results: rawResults,
          expires_at: expiresAt,
        },
        { onConflict: 'cache_key' },
      );

    if (cacheUpsertError) {
      console.error('Failed to upsert search_cache:', cacheUpsertError.message);
    }
  }

  // 5. Tratamento, deduplicação e cálculo do Score de Oportunidade
  const places = extractSerperPlaces(rawResults);
  const rawCount = places.length;
  const hasMore = rawCount > 0 && page < MAX_PAGINATION_PAGE;
  const seenPlaceIds = new Set<string>();
  const candidates: ProcessedLeadCandidate[] = [];

  for (const place of places) {
    const companyName = readTrimmedString(place.title);
    if (!companyName) {
      continue;
    }

    const cid = readIdentifier(place.cid);
    const placeId = readIdentifier(place.placeId);
    const address = readTrimmedString(place.address);

    const externalPlaceId =
      cid ?? placeId ?? buildFallbackPlaceId(companyName, address, city, state);

    if (seenPlaceIds.has(externalPlaceId)) {
      continue;
    }
    seenPlaceIds.add(externalPlaceId);

    const { websiteUrl, hasWebsite, isExternalLinkOnly } = evaluateWebsite(
      place.website,
    );

    if (onlyWithoutWebsite && hasWebsite) {
      continue;
    }

    const category =
      readTrimmedString(place.category) ?? readTrimmedString(place.type);
    const phoneRaw =
      readTrimmedString(place.phoneNumber) ?? readTrimmedString(place.phone);
    const whatsappNumber = formatWhatsAppNumber(phoneRaw);
    const rating = parseRating(place.rating);
    const reviewsCount = parseReviewsCount(place);
    const googleMapsUrl = buildGoogleMapsUrl(
      cid,
      placeId,
      companyName,
      address,
      city,
      state,
    );

    const { score, reasons } = calculateOpportunityScore({
      hasWebsite,
      isExternalLinkOnly,
      phoneRaw,
      rating,
      reviewsCount,
      address,
    });

    candidates.push({
      external_place_id: externalPlaceId,
      company_name: companyName,
      category,
      phone_raw: phoneRaw,
      whatsapp_number: whatsappNumber,
      website_url: websiteUrl,
      has_website: hasWebsite,
      rating,
      reviews_count: reviewsCount,
      address,
      city,
      state,
      google_maps_url: googleMapsUrl,
      opportunity_score: score,
      opportunity_reasons: reasons,
    });
  }

  let newLeads: ProcessedLeadCandidate[] = candidates;
  let skippedAlreadyOwned = 0;

  if (candidates.length > 0) {
    const candidateIds = candidates.map((item) => item.external_place_id);
    const { data: existingRows, error: existingLeadsError } = await supabaseAdmin
      .from('leads')
      .select('external_place_id')
      .eq('user_id', user.id)
      .in('external_place_id', candidateIds);

    if (existingLeadsError) {
      return jsonResponse(
        { error: 'Não foi possível verificar leads já salvos no CRM.' },
        500,
      );
    }

    const ownedPlaceIds = new Set<string>(
      (existingRows ?? [])
        .map((row) => readTrimmedString(row.external_place_id))
        .filter((id): id is string => id !== null),
    );

    newLeads = candidates.filter(
      (candidate) => !ownedPlaceIds.has(candidate.external_place_id),
    );
    skippedAlreadyOwned = candidates.length - newLeads.length;
  }

  const deliveryLimit = Math.min(
    newLeads.length,
    userBalance,
    MAX_LEADS_PER_SEARCH,
  );
  const leadsToDeliver = newLeads.slice(0, deliveryLimit);

  if (leadsToDeliver.length === 0) {
    return jsonResponse(
      {
        searchId: null,
        leads: [],
        creditsSpent: 0,
        newBalance: userBalance,
        fromCache,
        skippedAlreadyOwned,
        rawCount,
        hasMore,
        page,
      },
      200,
    );
  }

  // 6. Persistência da busca, débito atômico e salvamento dos leads no CRM
  const { data: searchRow, error: searchInsertError } = await supabaseAdmin
    .from('searches')
    .insert({
      user_id: user.id,
      niche,
      state,
      city,
      only_without_website: onlyWithoutWebsite,
      leads_delivered: leadsToDeliver.length,
      credits_spent: leadsToDeliver.length,
      from_cache: fromCache,
    })
    .select('id')
    .single();

  if (searchInsertError || !searchRow?.id) {
    return jsonResponse(
      { error: 'Não foi possível registrar o histórico da busca.' },
      500,
    );
  }

  const searchId = String(searchRow.id);

  const { data: debitedBalance, error: debitError } = await supabaseAdmin.rpc(
    'debit_user_credits',
    {
      p_user_id: user.id,
      p_amount: leadsToDeliver.length,
      p_reason: 'lead_search',
      p_reference_id: searchId,
    },
  );

  if (debitError) {
    await supabaseAdmin.from('searches').delete().eq('id', searchId);

    const isInsufficientCredits =
      debitError.code === 'P0001' ||
      debitError.message?.toLowerCase().includes('insufficient credits');

    if (isInsufficientCredits) {
      return jsonResponse(
        {
          error:
            'Seu saldo de créditos acabou. Faça upgrade para o plano Pro para continuar prospectando.',
          code: 'INSUFFICIENT_CREDITS',
        },
        402,
      );
    }

    return jsonResponse(
      { error: 'Não foi possível debitar seus créditos. Tente novamente.' },
      500,
    );
  }

  const leadRows = leadsToDeliver.map((lead) => ({
    user_id: user.id,
    search_id: searchId,
    external_place_id: lead.external_place_id,
    company_name: lead.company_name,
    category: lead.category,
    phone_raw: lead.phone_raw,
    whatsapp_number: lead.whatsapp_number,
    website_url: lead.website_url,
    has_website: lead.has_website,
    rating: lead.rating,
    reviews_count: lead.reviews_count,
    address: lead.address,
    city: lead.city,
    state: lead.state,
    google_maps_url: lead.google_maps_url,
    opportunity_score: lead.opportunity_score,
    opportunity_reasons: lead.opportunity_reasons,
    status: 'novo',
  }));

  const { data: savedLeads, error: leadsInsertError } = await supabaseAdmin
    .from('leads')
    .upsert(leadRows, {
      onConflict: 'user_id,external_place_id',
      ignoreDuplicates: true,
    })
    .select(
      'id, external_place_id, company_name, category, phone_raw, whatsapp_number, website_url, has_website, rating, reviews_count, address, city, state, google_maps_url, opportunity_score, opportunity_reasons, status',
    );

  if (leadsInsertError) {
    return jsonResponse(
      { error: 'Não foi possível salvar os leads encontrados no CRM.' },
      500,
    );
  }

  const normalizedLeads = (savedLeads ?? []).map((row) =>
    normalizeLeadResultRow(row as Record<string, unknown>),
  );

  const newBalance =
    typeof debitedBalance === 'number' && Number.isFinite(debitedBalance)
      ? debitedBalance
      : Math.max(0, userBalance - leadsToDeliver.length);

  return jsonResponse(
    {
      searchId,
      leads: normalizedLeads,
      creditsSpent: leadsToDeliver.length,
      newBalance,
      fromCache,
      skippedAlreadyOwned,
      rawCount,
      hasMore,
      page,
    },
    200,
  );
};
