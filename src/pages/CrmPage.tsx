import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { LeadDetailDrawer } from '../components/LeadDetailDrawer';
import {
  IN_PROGRESS_STATUSES,
  LEAD_STATUS_OPTIONS,
  exportLeadsToCsv,
  formatCurrencyCents,
  formatDateBr,
  getManualWhatsAppUrl,
  getScoreBadgeClasses,
  isFollowupOverdue,
  normalizeCrmLead,
  normalizeSearchText,
  type CrmLead,
  type LeadStatus,
} from '../lib/crm';
import { supabase } from '../lib/supabase';

type ViewMode = 'list' | 'kanban';
type StatusFilter = 'todos' | LeadStatus;

export function CrmPage() {
  const [leads, setLeads] = useState<CrmLead[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('todos');
  const [viewMode, setViewMode] = useState<ViewMode>('list');

  const [selectedLeadId, setSelectedLeadId] = useState<string | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);
  const [inlineError, setInlineError] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      const { data, error } = await supabase
        .from('leads')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        setLoadError('Não foi possível carregar seus leads do CRM. Tente novamente.');
        return;
      }

      setLeads((data ?? []).map((row) => normalizeCrmLead(row as Record<string, unknown>)));
    } catch {
      setLoadError('Erro de conexão ao consultar seus leads. Verifique sua internet.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchLeads();
  }, [fetchLeads]);

  const kpis = useMemo(() => {
    let novos = 0;
    let emAndamento = 0;
    let fechados = 0;
    let totalEstimatedCents = 0;

    for (const lead of leads) {
      if (lead.status === 'novo') {
        novos += 1;
      } else if (IN_PROGRESS_STATUSES.has(lead.status)) {
        emAndamento += 1;
      } else if (lead.status === 'fechado') {
        fechados += 1;
      }
      totalEstimatedCents += lead.estimated_value_cents;
    }

    return {
      total: leads.length,
      novos,
      emAndamento,
      fechados,
      totalEstimatedCents,
    };
  }, [leads]);

  const filteredLeads = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);

    return leads.filter((lead) => {
      if (statusFilter !== 'todos' && lead.status !== statusFilter) {
        return false;
      }

      if (!normalizedQuery) {
        return true;
      }

      const haystack = normalizeSearchText(
        [lead.company_name, lead.city ?? '', lead.state ?? '', lead.category ?? ''].join(' '),
      );

      return haystack.includes(normalizedQuery);
    });
  }, [leads, searchQuery, statusFilter]);

  const selectedLead = useMemo(
    () => leads.find((item) => item.id === selectedLeadId) ?? null,
    [leads, selectedLeadId],
  );

  const kanbanColumns = useMemo(() => {
    const grouped = new Map<LeadStatus, CrmLead[]>();
    for (const option of LEAD_STATUS_OPTIONS) {
      grouped.set(option.value, []);
    }

    for (const lead of filteredLeads) {
      const list = grouped.get(lead.status);
      if (list) {
        list.push(lead);
      }
    }

    const visibleOptions =
      statusFilter === 'todos'
        ? LEAD_STATUS_OPTIONS
        : LEAD_STATUS_OPTIONS.filter((option) => option.value === statusFilter);

    return visibleOptions.map((option) => {
      const items = grouped.get(option.value) ?? [];
      const columnValueCents = items.reduce((acc, item) => acc + item.estimated_value_cents, 0);
      return {
        ...option,
        items,
        columnValueCents,
      };
    });
  }, [filteredLeads, statusFilter]);

  const handleQuickStatusChange = async (lead: CrmLead, nextStatus: LeadStatus) => {
    if (lead.status === nextStatus) {
      return;
    }

    setInlineError(null);
    setUpdatingLeadId(lead.id);

    const previousStatus = lead.status;
    setLeads((prev) =>
      prev.map((item) => (item.id === lead.id ? { ...item, status: nextStatus } : item)),
    );

    try {
      const { error } = await supabase
        .from('leads')
        .update({ status: nextStatus })
        .eq('id', lead.id);

      if (error) {
        setLeads((prev) =>
          prev.map((item) => (item.id === lead.id ? { ...item, status: previousStatus } : item)),
        );
        setInlineError(`Não foi possível atualizar o status de "${lead.company_name}".`);
      }
    } catch {
      setLeads((prev) =>
        prev.map((item) => (item.id === lead.id ? { ...item, status: previousStatus } : item)),
      );
      setInlineError('Erro de conexão ao atualizar o status do lead.');
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleLeadUpdated = (updated: CrmLead) => {
    setLeads((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
  };

  const handleLeadDeleted = (leadId: string) => {
    setLeads((prev) => prev.filter((item) => item.id !== leadId));
    setSelectedLeadId((current) => (current === leadId ? null : current));
  };

  const hasActiveFilters = searchQuery.trim().length > 0 || statusFilter !== 'todos';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-app-text">CRM Simplificado</h1>
          <p className="text-sm text-app-muted">
            Gerencie seus leads prospectados, acompanhe follow-ups e registre cada contato manual
            sem disparos automáticos.
          </p>
        </div>

        <Link
          to="/buscar"
          className="inline-flex w-fit items-center justify-center rounded-lg bg-app-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-app-accent-hover"
        >
          + Buscar novos leads
        </Link>
      </div>

      {/* KPI Summary Cards */}
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5" aria-label="Resumo do CRM">
        <div className="rounded-xl border border-app-border bg-app-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-app-muted">Total de leads</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-app-text">{kpis.total}</p>
        </div>

        <div className="rounded-xl border border-app-border bg-app-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-app-muted">Novos</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-app-text">{kpis.novos}</p>
        </div>

        <div className="rounded-xl border border-app-border bg-app-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-app-muted">Em andamento</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-app-text">
            {kpis.emAndamento}
          </p>
        </div>

        <div className="rounded-xl border border-app-border bg-app-surface p-4 shadow-xs">
          <p className="text-xs font-medium text-app-muted">Fechados</p>
          <p className="mt-1.5 text-2xl font-bold tracking-tight text-emerald-700">
            {kpis.fechados}
          </p>
        </div>

        <div className="rounded-xl border border-app-border bg-app-surface p-4 shadow-xs sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-medium text-app-muted">Valor estimado no funil</p>
          <p className="mt-1.5 text-xl font-bold tracking-tight text-app-text">
            {formatCurrencyCents(kpis.totalEstimatedCents)}
          </p>
        </div>
      </section>

      {/* Filters & Actions Bar */}
      <section className="rounded-xl border border-app-border bg-app-surface p-4 shadow-xs">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid flex-1 gap-3 sm:grid-cols-12">
            <div className="sm:col-span-7">
              <label htmlFor="crm-search" className="sr-only">
                Buscar por empresa, cidade ou categoria
              </label>
              <input
                id="crm-search"
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar por empresa, cidade ou categoria..."
                className="w-full rounded-lg border border-app-border bg-app-bg px-3.5 py-2 text-sm text-app-text placeholder:text-app-muted/70 focus:border-app-accent focus:bg-app-surface focus:outline-none"
              />
            </div>

            <div className="sm:col-span-5">
              <label htmlFor="crm-status-filter" className="sr-only">
                Filtrar por status
              </label>
              <select
                id="crm-status-filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}
                className="w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-sm text-app-text focus:border-app-accent focus:bg-app-surface focus:outline-none"
              >
                <option value="todos">Todos os status</option>
                {LEAD_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 lg:justify-end">
            <div
              className="inline-flex rounded-lg border border-app-border bg-app-bg p-0.5"
              role="group"
              aria-label="Modo de visualização"
            >
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'list'
                    ? 'bg-app-surface text-app-text shadow-xs'
                    : 'text-app-muted hover:text-app-text'
                }`}
              >
                Lista
              </button>
              <button
                type="button"
                onClick={() => setViewMode('kanban')}
                className={`cursor-pointer rounded-md px-3 py-1.5 text-xs font-semibold transition-colors ${
                  viewMode === 'kanban'
                    ? 'bg-app-surface text-app-text shadow-xs'
                    : 'text-app-muted hover:text-app-text'
                }`}
              >
                Funil (Kanban)
              </button>
            </div>

            <button
              type="button"
              disabled={filteredLeads.length === 0}
              onClick={() => exportLeadsToCsv(filteredLeads)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3.5 py-2 text-xs font-semibold text-app-text transition-colors hover:bg-app-bg disabled:cursor-not-allowed disabled:opacity-50"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
                <polyline points="7 10 12 15 17 10" />
                <line x1="12" x2="12" y1="15" y2="3" />
              </svg>
              <span>Exportar CSV</span>
            </button>
          </div>
        </div>
      </section>

      {inlineError && (
        <div
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800"
          role="alert"
        >
          {inlineError}
        </div>
      )}

      {/* Loading State */}
      {loading && (
        <section
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-app-border bg-app-surface px-6 py-14 text-center"
          role="status"
          aria-live="polite"
        >
          <span
            className="h-6 w-6 animate-spin rounded-full border-2 border-app-border border-t-app-accent"
            aria-hidden="true"
          />
          <p className="text-sm font-medium text-app-muted">Carregando leads do seu CRM...</p>
        </section>
      )}

      {/* Error State */}
      {!loading && loadError && (
        <section
          className="flex flex-col items-center justify-center gap-3 rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center"
          role="alert"
        >
          <p className="text-sm font-semibold text-red-900">{loadError}</p>
          <button
            type="button"
            onClick={() => void fetchLeads()}
            className="cursor-pointer rounded-lg border border-red-300 bg-app-surface px-4 py-2 text-xs font-semibold text-red-800 transition-colors hover:bg-red-100"
          >
            Tentar novamente
          </button>
        </section>
      )}

      {/* Empty CRM State */}
      {!loading && !loadError && leads.length === 0 && (
        <section className="space-y-3 rounded-xl border border-dashed border-app-border bg-app-surface p-10 text-center">
          <p className="text-sm font-semibold text-app-text">Seu CRM ainda está vazio</p>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-app-muted">
            Faça sua primeira busca de negócios locais sem site e todos os leads encontrados serão
            salvos automaticamente aqui para você gerenciar.
          </p>
          <div className="pt-1">
            <Link
              to="/buscar"
              className="inline-flex items-center rounded-lg bg-app-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-app-accent-hover"
            >
              Buscar primeiros leads
            </Link>
          </div>
        </section>
      )}

      {/* Empty Filtered State */}
      {!loading && !loadError && leads.length > 0 && filteredLeads.length === 0 && (
        <section className="space-y-3 rounded-xl border border-dashed border-app-border bg-app-surface p-8 text-center">
          <p className="text-sm font-semibold text-app-text">
            Nenhum lead encontrado com os filtros atuais
          </p>
          <p className="text-xs text-app-muted">
            Ajuste o termo de busca ou selecione outro status do funil.
          </p>
          {hasActiveFilters && (
            <div className="pt-1">
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('todos');
                }}
                className="cursor-pointer rounded-lg border border-app-border bg-app-bg px-3.5 py-1.5 text-xs font-semibold text-app-text hover:bg-app-surface"
              >
                Limpar filtros
              </button>
            </div>
          )}
        </section>
      )}

      {/* List View */}
      {!loading && !loadError && filteredLeads.length > 0 && viewMode === 'list' && (
        <section className="space-y-3">
          {/* Desktop table */}
          <div className="hidden overflow-x-auto rounded-xl border border-app-border bg-app-surface shadow-xs md:block">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-app-border bg-app-bg text-xs font-semibold text-app-muted">
                  <th className="px-4 py-3">Empresa</th>
                  <th className="px-4 py-3">Local</th>
                  <th className="px-4 py-3">Score</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Valor est.</th>
                  <th className="px-4 py-3">Follow-up</th>
                  <th className="px-4 py-3 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-app-border">
                {filteredLeads.map((lead) => {
                  const whatsappUrl = getManualWhatsAppUrl(lead.whatsapp_number);
                  const overdue =
                    lead.status !== 'fechado' &&
                    lead.status !== 'perdido' &&
                    isFollowupOverdue(lead.next_followup_at);

                  return (
                    <tr key={lead.id} className="transition-colors hover:bg-app-bg/60">
                      <td className="px-4 py-3.5">
                        <div className="min-w-[180px] space-y-1">
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="cursor-pointer text-left font-semibold text-app-text hover:text-app-accent hover:underline"
                          >
                            {lead.company_name}
                          </button>
                          <div className="flex flex-wrap items-center gap-1.5 text-xs text-app-muted">
                            {lead.category && <span>{lead.category}</span>}
                            {!lead.has_website && (
                              <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2 py-0.2 text-[11px] font-medium text-emerald-800">
                                Sem site próprio
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 text-xs text-app-muted">
                        {[lead.city, lead.state].filter(Boolean).join(' - ') || '—'}
                      </td>

                      <td className="px-4 py-3.5">
                        {lead.opportunity_score !== null ? (
                          <span
                            className={`inline-flex rounded-full border px-2 py-0.5 text-xs font-semibold ${getScoreBadgeClasses(
                              lead.opportunity_score,
                            )}`}
                          >
                            {lead.opportunity_score}/100
                          </span>
                        ) : (
                          <span className="text-xs text-app-muted">—</span>
                        )}
                      </td>

                      <td className="px-4 py-3.5">
                        <select
                          aria-label={`Alterar status de ${lead.company_name}`}
                          value={lead.status}
                          disabled={updatingLeadId === lead.id}
                          onChange={(event) =>
                            void handleQuickStatusChange(lead, event.target.value as LeadStatus)
                          }
                          className="rounded-lg border border-app-border bg-app-surface px-2.5 py-1.5 text-xs font-medium text-app-text focus:border-app-accent focus:outline-none disabled:opacity-60"
                        >
                          {LEAD_STATUS_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>
                              {option.label}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="px-4 py-3.5 text-xs font-medium text-app-text">
                        {lead.estimated_value_cents > 0
                          ? formatCurrencyCents(lead.estimated_value_cents)
                          : '—'}
                      </td>

                      <td className="px-4 py-3.5 text-xs">
                        <span
                          className={
                            overdue ? 'font-semibold text-rose-700' : 'text-app-muted'
                          }
                        >
                          {formatDateBr(lead.next_followup_at)}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          {whatsappUrl && (
                            <a
                              href={whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Abrir WhatsApp manualmente"
                              className="rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 transition-colors hover:bg-emerald-100"
                            >
                              WhatsApp
                            </a>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedLeadId(lead.id)}
                            className="cursor-pointer rounded-lg border border-app-border bg-app-surface px-2.5 py-1.5 text-xs font-semibold text-app-text transition-colors hover:bg-app-bg"
                          >
                            Detalhes
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile cards */}
          <div className="grid gap-3 md:hidden">
            {filteredLeads.map((lead) => {
              const whatsappUrl = getManualWhatsAppUrl(lead.whatsapp_number);
              const overdue =
                lead.status !== 'fechado' &&
                lead.status !== 'perdido' &&
                isFollowupOverdue(lead.next_followup_at);

              return (
                <article
                  key={lead.id}
                  className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4 shadow-xs"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setSelectedLeadId(lead.id)}
                        className="cursor-pointer text-left text-sm font-semibold text-app-text hover:text-app-accent hover:underline"
                      >
                        {lead.company_name}
                      </button>
                      <p className="mt-0.5 text-xs text-app-muted">
                        {[lead.category, [lead.city, lead.state].filter(Boolean).join(' - ')]
                          .filter(Boolean)
                          .join(' · ')}
                      </p>
                    </div>
                    {lead.opportunity_score !== null && (
                      <span
                        className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold ${getScoreBadgeClasses(
                          lead.opportunity_score,
                        )}`}
                      >
                        {lead.opportunity_score}/100
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-app-muted">
                    <span>
                      Valor:{' '}
                      <strong className="font-semibold text-app-text">
                        {lead.estimated_value_cents > 0
                          ? formatCurrencyCents(lead.estimated_value_cents)
                          : '—'}
                      </strong>
                    </span>
                    <span className={overdue ? 'font-semibold text-rose-700' : ''}>
                      Follow-up: {formatDateBr(lead.next_followup_at)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 border-t border-app-border pt-3">
                    <select
                      aria-label={`Alterar status de ${lead.company_name}`}
                      value={lead.status}
                      disabled={updatingLeadId === lead.id}
                      onChange={(event) =>
                        void handleQuickStatusChange(lead, event.target.value as LeadStatus)
                      }
                      className="flex-1 rounded-lg border border-app-border bg-app-bg px-2.5 py-1.5 text-xs font-medium text-app-text focus:border-app-accent focus:outline-none"
                    >
                      {LEAD_STATUS_OPTIONS.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>

                    {whatsappUrl && (
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-800"
                      >
                        WhatsApp
                      </a>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedLeadId(lead.id)}
                      className="cursor-pointer rounded-lg border border-app-border bg-app-surface px-3 py-1.5 text-xs font-semibold text-app-text"
                    >
                      Detalhes
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Kanban View */}
      {!loading && !loadError && filteredLeads.length > 0 && viewMode === 'kanban' && (
        <section className="overflow-x-auto pb-2" aria-label="Funil Kanban de leads">
          <div className="flex min-w-max gap-4">
            {kanbanColumns.map((column) => (
              <div
                key={column.value}
                className="flex w-72 shrink-0 flex-col rounded-xl border border-app-border bg-app-surface"
              >
                <div className="border-b border-app-border px-4 py-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`h-2 w-2 rounded-full ${column.dotClasses}`} />
                      <h2 className="text-sm font-semibold text-app-text">{column.label}</h2>
                    </div>
                    <span className="rounded-full border border-app-border bg-app-bg px-2 py-0.5 text-xs font-semibold text-app-muted">
                      {column.items.length}
                    </span>
                  </div>
                  {column.columnValueCents > 0 && (
                    <p className="mt-1 text-xs text-app-muted">
                      {formatCurrencyCents(column.columnValueCents)}
                    </p>
                  )}
                </div>

                <div className="flex flex-1 flex-col gap-2.5 bg-app-bg/50 p-3">
                  {column.items.length === 0 ? (
                    <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-app-border bg-app-surface/60 px-3 py-8 text-center">
                      <p className="text-xs text-app-muted">Nenhum lead nesta etapa</p>
                    </div>
                  ) : (
                    column.items.map((lead) => {
                      const overdue =
                        lead.status !== 'fechado' &&
                        lead.status !== 'perdido' &&
                        isFollowupOverdue(lead.next_followup_at);

                      return (
                        <article
                          key={lead.id}
                          className="space-y-2.5 rounded-lg border border-app-border bg-app-surface p-3 shadow-xs transition-colors hover:border-app-text/30"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="cursor-pointer text-left text-sm font-semibold leading-snug text-app-text hover:text-app-accent hover:underline"
                            >
                              {lead.company_name}
                            </button>
                            {lead.opportunity_score !== null && (
                              <span
                                className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[11px] font-semibold ${getScoreBadgeClasses(
                                  lead.opportunity_score,
                                )}`}
                              >
                                {lead.opportunity_score}
                              </span>
                            )}
                          </div>

                          <p className="text-xs text-app-muted">
                            {[lead.category, [lead.city, lead.state].filter(Boolean).join(' - ')]
                              .filter(Boolean)
                              .join(' · ') || 'Sem categoria'}
                          </p>

                          {(lead.estimated_value_cents > 0 || lead.next_followup_at) && (
                            <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-app-muted">
                              {lead.estimated_value_cents > 0 && (
                                <span className="font-semibold text-app-text">
                                  {formatCurrencyCents(lead.estimated_value_cents)}
                                </span>
                              )}
                              {lead.next_followup_at && (
                                <span className={overdue ? 'font-semibold text-rose-700' : ''}>
                                  Follow-up: {formatDateBr(lead.next_followup_at)}
                                </span>
                              )}
                            </div>
                          )}

                          <div className="flex items-center gap-1.5 border-t border-app-border pt-2">
                            <select
                              aria-label={`Mover ${lead.company_name} para outro status`}
                              value={lead.status}
                              disabled={updatingLeadId === lead.id}
                              onChange={(event) =>
                                void handleQuickStatusChange(lead, event.target.value as LeadStatus)
                              }
                              className="min-w-0 flex-1 rounded-md border border-app-border bg-app-bg px-2 py-1 text-[11px] font-medium text-app-text focus:border-app-accent focus:outline-none"
                            >
                              {LEAD_STATUS_OPTIONS.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>

                            <button
                              type="button"
                              onClick={() => setSelectedLeadId(lead.id)}
                              className="shrink-0 cursor-pointer rounded-md border border-app-border bg-app-surface px-2 py-1 text-[11px] font-semibold text-app-text hover:bg-app-bg"
                            >
                              Abrir
                            </button>
                          </div>
                        </article>
                      );
                    })
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Detail Slide-Over Drawer */}
      <LeadDetailDrawer
        lead={selectedLead}
        onClose={() => setSelectedLeadId(null)}
        onLeadUpdated={handleLeadUpdated}
        onLeadDeleted={handleLeadDeleted}
      />
    </div>
  );
}
