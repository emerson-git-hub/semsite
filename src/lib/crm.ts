export type LeadStatus =
  | 'novo'
  | 'contatado'
  | 'proposta_enviada'
  | 'negociacao'
  | 'fechado'
  | 'perdido';

export type InteractionType = 'whatsapp' | 'ligacao' | 'email' | 'nota';

export interface CrmLead {
  id: string;
  user_id: string;
  search_id: string | null;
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
  city: string | null;
  state: string | null;
  google_maps_url: string | null;
  opportunity_score: number | null;
  opportunity_reasons: string[];
  status: LeadStatus;
  next_followup_at: string | null;
  estimated_value_cents: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface LeadInteraction {
  id: string;
  lead_id: string;
  user_id: string;
  type: InteractionType;
  content: string | null;
  created_at: string;
}

export interface LeadStatusConfig {
  value: LeadStatus;
  label: string;
  badgeClasses: string;
  dotClasses: string;
}

export const LEAD_STATUS_OPTIONS: readonly LeadStatusConfig[] = [
  {
    value: 'novo',
    label: 'Novo',
    badgeClasses: 'border-slate-200 bg-slate-100 text-slate-800',
    dotClasses: 'bg-slate-500',
  },
  {
    value: 'contatado',
    label: 'Contatado',
    badgeClasses: 'border-blue-200 bg-blue-50 text-blue-800',
    dotClasses: 'bg-blue-500',
  },
  {
    value: 'proposta_enviada',
    label: 'Proposta enviada',
    badgeClasses: 'border-indigo-200 bg-indigo-50 text-indigo-800',
    dotClasses: 'bg-indigo-500',
  },
  {
    value: 'negociacao',
    label: 'Negociação',
    badgeClasses: 'border-amber-200 bg-amber-50 text-amber-800',
    dotClasses: 'bg-amber-500',
  },
  {
    value: 'fechado',
    label: 'Fechado',
    badgeClasses: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    dotClasses: 'bg-emerald-500',
  },
  {
    value: 'perdido',
    label: 'Perdido',
    badgeClasses: 'border-rose-200 bg-rose-50 text-rose-800',
    dotClasses: 'bg-rose-500',
  },
] as const;

export const IN_PROGRESS_STATUSES = new Set<LeadStatus>([
  'contatado',
  'proposta_enviada',
  'negociacao',
]);

export const INTERACTION_TYPE_OPTIONS: readonly {
  value: InteractionType;
  label: string;
  badgeClasses: string;
}[] = [
  {
    value: 'whatsapp',
    label: 'WhatsApp',
    badgeClasses: 'border-emerald-200 bg-emerald-50 text-emerald-800',
  },
  {
    value: 'ligacao',
    label: 'Ligação',
    badgeClasses: 'border-blue-200 bg-blue-50 text-blue-800',
  },
  {
    value: 'email',
    label: 'E-mail',
    badgeClasses: 'border-indigo-200 bg-indigo-50 text-indigo-800',
  },
  {
    value: 'nota',
    label: 'Nota',
    badgeClasses: 'border-app-border bg-app-bg text-app-muted',
  },
] as const;

const VALID_LEAD_STATUSES = new Set<string>(LEAD_STATUS_OPTIONS.map((item) => item.value));
const VALID_INTERACTION_TYPES = new Set<string>(
  INTERACTION_TYPE_OPTIONS.map((item) => item.value),
);

export function normalizeLeadStatus(value: unknown): LeadStatus {
  if (typeof value === 'string' && VALID_LEAD_STATUSES.has(value)) {
    return value as LeadStatus;
  }
  return 'novo';
}

export function normalizeInteractionType(value: unknown): InteractionType {
  if (typeof value === 'string' && VALID_INTERACTION_TYPES.has(value)) {
    return value as InteractionType;
  }
  return 'nota';
}

export function getLeadStatusConfig(status: LeadStatus): LeadStatusConfig {
  return (
    LEAD_STATUS_OPTIONS.find((item) => item.value === status) ?? LEAD_STATUS_OPTIONS[0]
  );
}

export function getInteractionTypeConfig(type: InteractionType) {
  return (
    INTERACTION_TYPE_OPTIONS.find((item) => item.value === type) ??
    INTERACTION_TYPE_OPTIONS[3]
  );
}

export function normalizeCrmLead(row: Record<string, unknown>): CrmLead {
  const rawReasons = row.opportunity_reasons;
  const reasons = Array.isArray(rawReasons)
    ? rawReasons.filter((item): item is string => typeof item === 'string')
    : [];

  const parsedRating =
    typeof row.rating === 'number'
      ? row.rating
      : typeof row.rating === 'string' && row.rating.trim().length > 0
        ? Number(row.rating)
        : null;

  return {
    id: String(row.id ?? ''),
    user_id: String(row.user_id ?? ''),
    search_id: typeof row.search_id === 'string' ? row.search_id : null,
    external_place_id: String(row.external_place_id ?? ''),
    company_name: String(row.company_name ?? ''),
    category: typeof row.category === 'string' ? row.category : null,
    phone_raw: typeof row.phone_raw === 'string' ? row.phone_raw : null,
    whatsapp_number: typeof row.whatsapp_number === 'string' ? row.whatsapp_number : null,
    website_url: typeof row.website_url === 'string' ? row.website_url : null,
    has_website: Boolean(row.has_website),
    rating: parsedRating !== null && Number.isFinite(parsedRating) ? parsedRating : null,
    reviews_count:
      typeof row.reviews_count === 'number' && Number.isFinite(row.reviews_count)
        ? row.reviews_count
        : 0,
    address: typeof row.address === 'string' ? row.address : null,
    city: typeof row.city === 'string' ? row.city : null,
    state: typeof row.state === 'string' ? row.state : null,
    google_maps_url: typeof row.google_maps_url === 'string' ? row.google_maps_url : null,
    opportunity_score:
      typeof row.opportunity_score === 'number' && Number.isFinite(row.opportunity_score)
        ? row.opportunity_score
        : null,
    opportunity_reasons: reasons,
    status: normalizeLeadStatus(row.status),
    next_followup_at:
      typeof row.next_followup_at === 'string' ? row.next_followup_at : null,
    estimated_value_cents:
      typeof row.estimated_value_cents === 'number' &&
      Number.isFinite(row.estimated_value_cents)
        ? Math.max(0, Math.round(row.estimated_value_cents))
        : 0,
    notes: typeof row.notes === 'string' ? row.notes : null,
    created_at: String(row.created_at ?? ''),
    updated_at: String(row.updated_at ?? ''),
  };
}

export function normalizeLeadInteraction(row: Record<string, unknown>): LeadInteraction {
  return {
    id: String(row.id ?? ''),
    lead_id: String(row.lead_id ?? ''),
    user_id: String(row.user_id ?? ''),
    type: normalizeInteractionType(row.type),
    content: typeof row.content === 'string' ? row.content : null,
    created_at: String(row.created_at ?? ''),
  };
}

export function normalizeSearchText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function formatCurrencyCents(cents: number): string {
  return (cents / 100).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

export function formatCentsForInput(cents: number): string {
  if (!cents || cents <= 0) {
    return '';
  }
  return (cents / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function parseReaisToCents(raw: string): number {
  const cleaned = raw.replace(/[^\d.,]/g, '').trim();
  if (!cleaned) {
    return 0;
  }

  let normalized = cleaned;
  const hasComma = cleaned.includes(',');
  const hasDot = cleaned.includes('.');

  if (hasComma && hasDot) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      normalized = cleaned.replace(/\./g, '').replace(',', '.');
    } else {
      normalized = cleaned.replace(/,/g, '');
    }
  } else if (hasComma) {
    normalized = cleaned.replace(',', '.');
  } else if (hasDot) {
    const parts = cleaned.split('.');
    if (parts.length > 2 || (parts.length === 2 && parts[1].length === 3)) {
      normalized = cleaned.replace(/\./g, '');
    }
  }

  const numeric = Number(normalized);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }

  return Math.round(numeric * 100);
}

export function formatDateBr(dateIso: string | null): string {
  if (!dateIso) {
    return '—';
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateIso);
  if (!match) {
    return dateIso;
  }
  return `${match[3]}/${match[2]}/${match[1]}`;
}

export function formatDateTimeBr(tsIso: string): string {
  if (!tsIso) {
    return '';
  }
  const parsed = new Date(tsIso);
  if (Number.isNaN(parsed.getTime())) {
    return tsIso;
  }
  return parsed.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function isFollowupOverdue(dateIso: string | null): boolean {
  if (!dateIso) {
    return false;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(dateIso);
  if (!match) {
    return false;
  }
  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(
    now.getDate(),
  ).padStart(2, '0')}`;
  return `${match[1]}-${match[2]}-${match[3]}` < todayStr;
}

export function normalizeExternalUrl(rawUrl: string | null): string | null {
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

export function getDisplayHost(safeUrl: string): string {
  try {
    return new URL(safeUrl).hostname.replace(/^www\./i, '');
  } catch {
    return safeUrl;
  }
}

export function getManualWhatsAppUrl(whatsappNumber: string | null): string | null {
  if (!whatsappNumber) {
    return null;
  }
  const digits = whatsappNumber.replace(/\D/g, '');
  if (!digits) {
    return null;
  }
  return `https://wa.me/${digits}`;
}

export function getScoreBadgeClasses(score: number | null): string {
  if (score === null) {
    return 'border-app-border bg-app-bg text-app-muted';
  }
  if (score >= 75) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-800';
  }
  if (score >= 50) {
    return 'border-blue-200 bg-blue-50 text-blue-800';
  }
  return 'border-app-border bg-app-bg text-app-muted';
}

export function buildSuggestedApproachMessage(lead: CrmLead): string {
  const company = lead.company_name.trim() || 'sua empresa';
  const location = lead.city?.trim() ? ` em ${lead.city.trim()}` : '';
  const siteNote = lead.has_website
    ? 'vi o trabalho de vocês no Google e identifiquei oportunidades de melhorar a presença digital'
    : 'vi o perfil de vocês no Google e notei que ainda não contam com um site próprio';

  return `Olá, equipe da ${company}! Tudo bem? Encontrei vocês buscando negócios${location}, ${siteNote}. Trabalho criando sites profissionais e rápidos para empresas locais gerarem mais contatos no Google. Posso te enviar uma ideia rápida de como ficaria para a ${company}?`;
}

function escapeCsvCell(value: string): string {
  const escaped = value.replace(/"/g, '""');
  return `"${escaped}"`;
}

export function exportLeadsToCsv(leads: CrmLead[]): void {
  const headers = [
    'Empresa',
    'Categoria',
    'Cidade',
    'UF',
    'Telefone',
    'Score',
    'Status',
    'Valor estimado (R$)',
    'Próximo follow-up',
    'Notas',
  ];

  const rows = leads.map((lead) => {
    const statusLabel = getLeadStatusConfig(lead.status).label;
    const valueReais = (lead.estimated_value_cents / 100).toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

    return [
      lead.company_name,
      lead.category ?? '',
      lead.city ?? '',
      lead.state ?? '',
      lead.phone_raw ?? '',
      lead.opportunity_score !== null ? String(lead.opportunity_score) : '',
      statusLabel,
      valueReais,
      lead.next_followup_at ? formatDateBr(lead.next_followup_at) : '',
      lead.notes ?? '',
    ].map(escapeCsvCell);
  });

  const csvContent =
    '\uFEFF' + [headers.map(escapeCsvCell).join(','), ...rows.map((r) => r.join(','))].join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const today = new Date().toISOString().slice(0, 10);

  link.href = url;
  link.download = `semsite-leads-${today}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
