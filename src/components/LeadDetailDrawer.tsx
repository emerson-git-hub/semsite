import { useEffect, useState, type FormEvent } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  INTERACTION_TYPE_OPTIONS,
  LEAD_STATUS_OPTIONS,
  buildSuggestedApproachMessage,
  formatCentsForInput,
  formatDateTimeBr,
  getDisplayHost,
  getInteractionTypeConfig,
  getLeadStatusConfig,
  getManualWhatsAppUrl,
  getScoreBadgeClasses,
  normalizeCrmLead,
  normalizeExternalUrl,
  normalizeLeadInteraction,
  parseReaisToCents,
  type CrmLead,
  type InteractionType,
  type LeadInteraction,
  type LeadStatus,
} from '../lib/crm';
import { supabase } from '../lib/supabase';

interface LeadDetailDrawerProps {
  lead: CrmLead | null;
  onClose: () => void;
  onLeadUpdated: (updated: CrmLead) => void;
  onLeadDeleted: (leadId: string) => void;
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

function StarIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 shrink-0 text-amber-500"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.957a1 1 0 0 0 .95.69h4.162c.969 0 1.371 1.24.588 1.81l-3.367 2.447a1 1 0 0 0-.364 1.118l1.286 3.957c.3.921-.755 1.688-1.538 1.118l-3.367-2.447a1 1 0 0 0-1.176 0l-3.367 2.447c-.783.57-1.838-.197-1.538-1.118l1.286-3.957a1 1 0 0 0-.364-1.118L2.063 9.384c-.783-.57-.38-1.81.588-1.81h4.162a1 1 0 0 0 .95-.69l1.286-3.957Z" />
    </svg>
  );
}

export function LeadDetailDrawer({
  lead,
  onClose,
  onLeadUpdated,
  onLeadDeleted,
}: LeadDetailDrawerProps) {
  const { user } = useAuth();

  // Form state for editing lead
  const [status, setStatus] = useState<LeadStatus>('novo');
  const [nextFollowupAt, setNextFollowupAt] = useState('');
  const [estimatedValueInput, setEstimatedValueInput] = useState('');
  const [notes, setNotes] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Delete confirmation state
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Suggested manual approach state
  const [approachText, setApproachText] = useState('');
  const [copiedMessage, setCopiedMessage] = useState(false);

  // Interactions state
  const [interactions, setInteractions] = useState<LeadInteraction[]>([]);
  const [loadingInteractions, setLoadingInteractions] = useState(false);
  const [interactionsError, setInteractionsError] = useState<string | null>(null);
  const [interactionType, setInteractionType] = useState<InteractionType>('whatsapp');
  const [interactionContent, setInteractionContent] = useState('');
  const [isAddingInteraction, setIsAddingInteraction] = useState(false);

  // Sync form fields when selected lead changes
  useEffect(() => {
    if (!lead) {
      return;
    }

    setStatus(lead.status);
    setNextFollowupAt(lead.next_followup_at ?? '');
    setEstimatedValueInput(formatCentsForInput(lead.estimated_value_cents));
    setNotes(lead.notes ?? '');
    setSaveMessage(null);
    setSaveError(null);
    setConfirmingDelete(false);
    setIsDeleting(false);
    setApproachText(buildSuggestedApproachMessage(lead));
    setCopiedMessage(false);
    setInteractionType('whatsapp');
    setInteractionContent('');
    setInteractionsError(null);
  }, [lead?.id]);

  // Keep status synced if updated from outside while drawer is open
  useEffect(() => {
    if (lead) {
      setStatus(lead.status);
    }
  }, [lead?.status]);

  // Fetch interactions for the active lead
  useEffect(() => {
    if (!lead) {
      setInteractions([]);
      return;
    }

    let active = true;
    const loadInteractions = async () => {
      setLoadingInteractions(true);
      setInteractionsError(null);

      try {
        const { data, error } = await supabase
          .from('lead_interactions')
          .select('id, lead_id, user_id, type, content, created_at')
          .eq('lead_id', lead.id)
          .order('created_at', { ascending: false });

        if (!active) {
          return;
        }

        if (error) {
          setInteractionsError('Não foi possível carregar o histórico de interações.');
          return;
        }

        setInteractions(
          (data ?? []).map((row) => normalizeLeadInteraction(row as Record<string, unknown>)),
        );
      } catch {
        if (active) {
          setInteractionsError('Erro de conexão ao carregar interações.');
        }
      } finally {
        if (active) {
          setLoadingInteractions(false);
        }
      }
    };

    void loadInteractions();

    return () => {
      active = false;
    };
  }, [lead?.id]);

  // Close drawer with Escape key
  useEffect(() => {
    if (!lead) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [lead, onClose]);

  if (!lead) {
    return null;
  }

  const safeWebsiteUrl = lead.website_url ? normalizeExternalUrl(lead.website_url) : null;
  const safeMapsUrl = normalizeExternalUrl(lead.google_maps_url);
  const whatsappUrl = getManualWhatsAppUrl(lead.whatsapp_number);
  const statusConfig = getLeadStatusConfig(lead.status);
  const locationText = [lead.city, lead.state].filter(Boolean).join(' - ');

  const handleCopyMessage = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(approachText);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = approachText;
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopiedMessage(true);
      window.setTimeout(() => setCopiedMessage(false), 2500);
    } catch {
      setCopiedMessage(false);
    }
  };

  const handleSaveLead = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaveError(null);
    setSaveMessage(null);
    setIsSaving(true);

    const estimatedValueCents = parseReaisToCents(estimatedValueInput);

    try {
      const { data, error } = await supabase
        .from('leads')
        .update({
          status,
          next_followup_at: nextFollowupAt.trim() ? nextFollowupAt.trim() : null,
          estimated_value_cents: estimatedValueCents,
          notes: notes.trim() ? notes.trim() : null,
        })
        .eq('id', lead.id)
        .select('*')
        .single();

      if (error || !data) {
        setSaveError('Não foi possível salvar as alterações deste lead. Tente novamente.');
        return;
      }

      const updated = normalizeCrmLead(data as Record<string, unknown>);
      setEstimatedValueInput(formatCentsForInput(updated.estimated_value_cents));
      onLeadUpdated(updated);
      setSaveMessage('Alterações salvas com sucesso.');
      window.setTimeout(() => setSaveMessage(null), 3000);
    } catch {
      setSaveError('Erro de conexão ao salvar alterações.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteLead = async () => {
    setSaveError(null);
    setIsDeleting(true);

    try {
      const { error } = await supabase.from('leads').delete().eq('id', lead.id);

      if (error) {
        setSaveError('Não foi possível excluir este lead. Tente novamente.');
        setConfirmingDelete(false);
        return;
      }

      onLeadDeleted(lead.id);
      onClose();
    } catch {
      setSaveError('Erro de conexão ao excluir o lead.');
      setConfirmingDelete(false);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleAddInteraction = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = interactionContent.trim();

    if (!trimmed || !user) {
      return;
    }

    setInteractionsError(null);
    setIsAddingInteraction(true);

    try {
      const { data, error } = await supabase
        .from('lead_interactions')
        .insert({
          lead_id: lead.id,
          user_id: user.id,
          type: interactionType,
          content: trimmed,
        })
        .select('id, lead_id, user_id, type, content, created_at')
        .single();

      if (error || !data) {
        setInteractionsError('Não foi possível registrar a interação. Tente novamente.');
        return;
      }

      const created = normalizeLeadInteraction(data as Record<string, unknown>);
      setInteractions((prev) => [created, ...prev]);
      setInteractionContent('');
    } catch {
      setInteractionsError('Erro de conexão ao registrar interação.');
    } finally {
      setIsAddingInteraction(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/35"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lead-drawer-title"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <div className="flex h-full w-full max-w-xl flex-col border-l border-app-border bg-app-surface shadow-xl">
        {/* Drawer Header */}
        <div className="flex items-start justify-between gap-4 border-b border-app-border px-5 py-4 sm:px-6">
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${statusConfig.badgeClasses}`}
              >
                {statusConfig.label}
              </span>
              {lead.opportunity_score !== null && (
                <span
                  className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${getScoreBadgeClasses(
                    lead.opportunity_score,
                  )}`}
                >
                  Score {lead.opportunity_score}/100
                </span>
              )}
            </div>
            <h2
              id="lead-drawer-title"
              className="truncate text-lg font-bold tracking-tight text-app-text"
            >
              {lead.company_name}
            </h2>
            {(lead.category || locationText) && (
              <p className="text-xs text-app-muted">
                {[lead.category, locationText].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar detalhes do lead"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-lg border border-app-border bg-app-surface text-app-muted transition-colors hover:bg-app-bg hover:text-app-text"
          >
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>

        {/* Drawer Scrollable Body */}
        <div className="flex-1 space-y-6 overflow-y-auto bg-app-bg px-5 py-5 sm:px-6">
          {/* Business info card */}
          <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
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
                      className="inline-flex items-center gap-1 rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-medium text-app-muted transition-colors hover:border-app-text/40 hover:text-app-text"
                    >
                      <span>Ver perfil/link externo</span>
                      <ExternalLinkIcon />
                    </a>
                  )}
                </>
              ) : safeWebsiteUrl ? (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-800 transition-colors hover:bg-blue-100"
                >
                  <span>{getDisplayHost(safeWebsiteUrl)}</span>
                  <ExternalLinkIcon />
                </a>
              ) : null}

              {lead.rating !== null && (
                <span className="inline-flex items-center gap-1 rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs text-app-text">
                  <StarIcon />
                  <strong>
                    {lead.rating.toLocaleString('pt-BR', {
                      minimumFractionDigits: 1,
                      maximumFractionDigits: 1,
                    })}
                  </strong>
                  <span className="text-app-muted">
                    ({lead.reviews_count.toLocaleString('pt-BR')}{' '}
                    {lead.reviews_count === 1 ? 'avaliação' : 'avaliações'})
                  </span>
                </span>
              )}
            </div>

            {lead.opportunity_reasons.length > 0 && (
              <div className="space-y-1">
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

            <dl className="grid gap-2 border-t border-app-border pt-3 text-xs sm:grid-cols-2">
              <div>
                <dt className="font-medium text-app-muted">Telefone</dt>
                <dd className="mt-0.5 font-medium text-app-text">
                  {lead.phone_raw || 'Não informado'}
                </dd>
              </div>
              <div>
                <dt className="font-medium text-app-muted">Localização</dt>
                <dd className="mt-0.5 text-app-text">{locationText || 'Não informada'}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-medium text-app-muted">Endereço</dt>
                <dd className="mt-0.5 text-app-text">{lead.address || 'Não informado'}</dd>
              </div>
            </dl>

            <div className="flex flex-wrap gap-2 border-t border-app-border pt-3">
              {safeMapsUrl && (
                <a
                  href={safeMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3 py-1.5 text-xs font-semibold text-app-text transition-colors hover:bg-app-bg"
                >
                  <span>Abrir no Maps</span>
                  <ExternalLinkIcon />
                </a>
              )}

              {safeWebsiteUrl && (
                <a
                  href={safeWebsiteUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3 py-1.5 text-xs font-semibold text-app-text transition-colors hover:bg-app-bg"
                >
                  <span>{lead.has_website ? 'Abrir site' : 'Ver perfil/link externo'}</span>
                  <ExternalLinkIcon />
                </a>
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
            </div>
          </section>

          {/* Suggested manual outreach block */}
          <section className="space-y-3 rounded-xl border border-app-border bg-app-surface p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-app-text">
                  Sugestão de abordagem manual
                </h3>
                <p className="mt-0.5 text-xs text-app-muted">
                  Envio 100% manual — sem disparos automáticos. Personalize, copie e envie você
                  mesmo.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setApproachText(buildSuggestedApproachMessage(lead))}
                className="shrink-0 cursor-pointer text-xs font-medium text-app-muted underline-offset-2 hover:text-app-text hover:underline"
              >
                Restaurar
              </button>
            </div>

            <textarea
              rows={4}
              value={approachText}
              onChange={(event) => setApproachText(event.target.value)}
              aria-label="Mensagem sugerida para abordagem manual"
              className="w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-xs leading-relaxed text-app-text focus:border-app-accent focus:bg-app-surface focus:outline-none"
            />

            <div className="flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => void handleCopyMessage()}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-app-border bg-app-surface px-3.5 py-1.5 text-xs font-semibold text-app-text transition-colors hover:bg-app-bg"
              >
                {copiedMessage ? 'Mensagem copiada!' : 'Copiar mensagem'}
              </button>
              {whatsappUrl && (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-emerald-700 hover:text-emerald-900 hover:underline"
                >
                  Abrir WhatsApp manualmente →
                </a>
              )}
            </div>
          </section>

          {/* Editable lead form */}
          <section className="rounded-xl border border-app-border bg-app-surface p-4">
            <h3 className="text-sm font-semibold text-app-text">Dados do funil</h3>

            <form onSubmit={(event) => void handleSaveLead(event)} className="mt-3 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="drawer-status" className="block text-xs font-medium text-app-muted">
                    Status do funil
                  </label>
                  <select
                    id="drawer-status"
                    value={status}
                    onChange={(event) => setStatus(event.target.value as LeadStatus)}
                    disabled={isSaving || isDeleting}
                    className="mt-1 w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-sm text-app-text focus:border-app-accent focus:bg-app-surface focus:outline-none"
                  >
                    {LEAD_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="drawer-followup"
                    className="block text-xs font-medium text-app-muted"
                  >
                    Próximo follow-up
                  </label>
                  <input
                    id="drawer-followup"
                    type="date"
                    value={nextFollowupAt}
                    onChange={(event) => setNextFollowupAt(event.target.value)}
                    disabled={isSaving || isDeleting}
                    className="mt-1 w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-sm text-app-text focus:border-app-accent focus:bg-app-surface focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="drawer-value" className="block text-xs font-medium text-app-muted">
                  Valor estimado do projeto (R$)
                </label>
                <input
                  id="drawer-value"
                  type="text"
                  inputMode="decimal"
                  value={estimatedValueInput}
                  onChange={(event) => setEstimatedValueInput(event.target.value)}
                  placeholder="Ex.: 1.500,00"
                  disabled={isSaving || isDeleting}
                  className="mt-1 w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-sm text-app-text placeholder:text-app-muted/70 focus:border-app-accent focus:bg-app-surface focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="drawer-notes" className="block text-xs font-medium text-app-muted">
                  Anotações
                </label>
                <textarea
                  id="drawer-notes"
                  rows={3}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Anote detalhes da conversa, decisor, prazo ou proposta..."
                  disabled={isSaving || isDeleting}
                  className="mt-1 w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-sm text-app-text placeholder:text-app-muted/70 focus:border-app-accent focus:bg-app-surface focus:outline-none"
                />
              </div>

              {saveError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                  {saveError}
                </p>
              )}

              {saveMessage && (
                <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-800">
                  {saveMessage}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-app-border pt-3">
                <button
                  type="submit"
                  disabled={isSaving || isDeleting}
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-app-accent px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-app-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isSaving ? 'Salvando...' : 'Salvar alterações'}
                </button>

                {!confirmingDelete ? (
                  <button
                    type="button"
                    disabled={isSaving || isDeleting}
                    onClick={() => setConfirmingDelete(true)}
                    className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-700 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    Excluir lead
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-rose-700">Confirmar exclusão?</span>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => void handleDeleteLead()}
                      className="cursor-pointer rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-rose-700 disabled:opacity-60"
                    >
                      {isDeleting ? 'Excluindo...' : 'Sim, excluir'}
                    </button>
                    <button
                      type="button"
                      disabled={isDeleting}
                      onClick={() => setConfirmingDelete(false)}
                      className="cursor-pointer rounded-lg border border-app-border bg-app-surface px-2.5 py-1.5 text-xs font-medium text-app-muted hover:text-app-text"
                    >
                      Cancelar
                    </button>
                  </div>
                )}
              </div>
            </form>
          </section>

          {/* Interactions history */}
          <section className="space-y-4 rounded-xl border border-app-border bg-app-surface p-4">
            <div>
              <h3 className="text-sm font-semibold text-app-text">Histórico de interações</h3>
              <p className="mt-0.5 text-xs text-app-muted">
                Registre manualmente ligações, mensagens enviadas, e-mails ou anotações de contato.
              </p>
            </div>

            <form
              onSubmit={(event) => void handleAddInteraction(event)}
              className="space-y-3 rounded-lg border border-app-border bg-app-bg p-3"
            >
              <div className="flex flex-wrap items-center gap-2">
                {INTERACTION_TYPE_OPTIONS.map((option) => {
                  const isSelected = interactionType === option.value;
                  return (
                    <button
                      key={option.value}
                      type="button"
                      onClick={() => setInteractionType(option.value)}
                      className={`cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors ${
                        isSelected
                          ? 'border-app-accent bg-blue-50 text-app-accent'
                          : 'border-app-border bg-app-surface text-app-muted hover:text-app-text'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>

              <textarea
                rows={2}
                value={interactionContent}
                onChange={(event) => setInteractionContent(event.target.value)}
                placeholder="Descreva o que foi conversado ou o próximo passo..."
                disabled={isAddingInteraction}
                className="w-full rounded-lg border border-app-border bg-app-surface px-3 py-2 text-xs text-app-text placeholder:text-app-muted/70 focus:border-app-accent focus:outline-none"
              />

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={isAddingInteraction || !interactionContent.trim()}
                  className="inline-flex cursor-pointer items-center rounded-lg border border-app-border bg-app-surface px-3.5 py-1.5 text-xs font-semibold text-app-text transition-colors hover:bg-app-bg disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {isAddingInteraction ? 'Registrando...' : 'Adicionar interação'}
                </button>
              </div>
            </form>

            {interactionsError && (
              <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {interactionsError}
              </p>
            )}

            {loadingInteractions ? (
              <p className="py-4 text-center text-xs text-app-muted">Carregando histórico...</p>
            ) : interactions.length === 0 ? (
              <p className="rounded-lg border border-dashed border-app-border py-5 text-center text-xs text-app-muted">
                Nenhuma interação registrada para este lead ainda.
              </p>
            ) : (
              <ul className="space-y-2.5">
                {interactions.map((item) => {
                  const typeConfig = getInteractionTypeConfig(item.type);
                  return (
                    <li
                      key={item.id}
                      className="rounded-lg border border-app-border bg-app-bg p-3"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold ${typeConfig.badgeClasses}`}
                        >
                          {typeConfig.label}
                        </span>
                        <time className="text-[11px] text-app-muted">
                          {formatDateTimeBr(item.created_at)}
                        </time>
                      </div>
                      {item.content && (
                        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-app-text">
                          {item.content}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
