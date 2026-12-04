import { createClient } from '@supabase/supabase-js';

interface Env {
  VITE_SUPABASE_URL?: string;
  SUPABASE_SERVICE_ROLE_KEY?: string;
  CAKTO_WEBHOOK_SECRET?: string;
  PAYMENT_WEBHOOK_SECRET?: string;
}

type JsonRecord = Record<string, unknown>;

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
} as const;

const PRO_MONTHLY_CREDITS_FALLBACK = 500;
const SUBSCRIPTION_PERIOD_MS = 30 * 24 * 60 * 60 * 1000;

const ACTIVATION_EVENTS = new Set<string>([
  'purchase_approved',
  'subscription_created',
  'subscription_renewed',
]);

const DEACTIVATION_EVENTS = new Set<string>([
  'subscription_canceled',
  'subscription_cancelled',
  'refund',
  'chargeback',
  'subscription_overdue',
]);

function jsonResponse(payload: Record<string, unknown>, status: number): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

function asRecord(value: unknown): JsonRecord | null {
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    return value as JsonRecord;
  }
  return null;
}

function readString(value: unknown): string | null {
  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }
  return null;
}

function constantTimeEquals(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);

  if (aBytes.length !== bBytes.length) {
    return false;
  }

  let diff = 0;
  for (let i = 0; i < aBytes.length; i += 1) {
    diff |= aBytes[i] ^ bBytes[i];
  }
  return diff === 0;
}

/**
 * Espelha a função SQL public.normalize_email(email TEXT) de 001_initial_schema.sql
 * para garantir match exato com profiles.normalized_email.
 */
function normalizeEmail(email: string): string {
  const cleaned = email.toLowerCase().replace(/\s+/g, '');
  const atIndex = cleaned.indexOf('@');

  if (atIndex === -1) {
    return cleaned;
  }

  let local = cleaned.slice(0, atIndex);
  let domain = cleaned.slice(atIndex + 1);

  if (domain === 'gmail.com' || domain === 'googlemail.com') {
    domain = 'gmail.com';
    const plusIndex = local.indexOf('+');
    if (plusIndex !== -1) {
      local = local.slice(0, plusIndex);
    }
    local = local.replace(/\./g, '');
  }

  return `${local}@${domain}`;
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

function extractEventType(payload: JsonRecord, data: JsonRecord | null): string {
  const raw =
    readString(payload.event) ??
    readString(payload.event_type) ??
    readString(payload.type) ??
    readString(data?.event) ??
    readString(data?.event_type) ??
    readString(data?.status) ??
    'unknown';

  return raw.toLowerCase().replace(/[\s.-]+/g, '_');
}

function extractCustomerEmail(payload: JsonRecord, data: JsonRecord | null): string | null {
  const dataCustomer = asRecord(data?.customer);
  const dataBuyer = asRecord(data?.buyer);
  const dataClient = asRecord(data?.client);
  const payloadCustomer = asRecord(payload.customer);
  const payloadBuyer = asRecord(payload.buyer);

  return (
    readString(dataCustomer?.email) ??
    readString(dataBuyer?.email) ??
    readString(dataClient?.email) ??
    readString(data?.customer_email) ??
    readString(data?.email) ??
    readString(payloadCustomer?.email) ??
    readString(payloadBuyer?.email) ??
    readString(payload.customer_email) ??
    readString(payload.email)
  );
}

function extractProviderSubscriptionId(
  payload: JsonRecord,
  data: JsonRecord | null,
): string | null {
  const dataSubscription = asRecord(data?.subscription);
  const payloadSubscription = asRecord(payload.subscription);

  return (
    readString(dataSubscription?.id) ??
    readString(data?.subscription_id) ??
    readString(data?.subscriptionId) ??
    readString(payloadSubscription?.id) ??
    readString(payload.subscription_id) ??
    readString(payload.subscriptionId) ??
    null
  );
}

async function extractGatewayEventId(
  payload: JsonRecord,
  data: JsonRecord | null,
  eventType: string,
  providerSubscriptionId: string | null,
  customerEmail: string | null,
): Promise<string> {
  const rawEventId =
    readString(payload.event_id) ??
    readString(payload.eventId) ??
    readString(payload.id) ??
    readString(data?.id) ??
    readString(data?.refId) ??
    readString(data?.ref_id) ??
    readString(data?.transaction_id) ??
    readString(data?.transactionId) ??
    readString(data?.order_id) ??
    readString(data?.orderId) ??
    providerSubscriptionId;

  if (rawEventId) {
    return `cakto:${eventType}:${rawEventId}`;
  }

  const fallbackHash = await sha256Hex(
    `${eventType}|${customerEmail ?? ''}|${JSON.stringify(data ?? payload)}`,
  );
  return `cakto:${eventType}:${fallbackHash.slice(0, 32)}`;
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let rawBody: unknown;
  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse({ ok: false, error: 'Payload JSON inválido.' }, 400);
  }

  const payload = asRecord(rawBody);
  if (!payload) {
    return jsonResponse({ ok: false, error: 'Estrutura de payload inválida.' }, 400);
  }

  // 1. Validação de autenticidade do segredo Cakto (quando configurado)
  const expectedSecret =
    env.CAKTO_WEBHOOK_SECRET?.trim() || env.PAYMENT_WEBHOOK_SECRET?.trim() || '';

  if (expectedSecret) {
    const providedSecret =
      readString(payload.secret) ??
      request.headers.get('x-cakto-secret')?.trim() ??
      request.headers.get('x-webhook-secret')?.trim() ??
      '';

    if (!providedSecret || !constantTimeEquals(providedSecret, expectedSecret)) {
      return jsonResponse({ ok: false, error: 'Webhook não autorizado.' }, 401);
    }
  }

  // 2. Cliente admin Supabase
  const supabaseUrl = env.VITE_SUPABASE_URL?.trim();
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();

  if (!supabaseUrl || !serviceRoleKey) {
    return jsonResponse(
      { ok: false, error: 'Configuração de servidor indisponível.' },
      500,
    );
  }

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });

  // 3. Extração normalizada dos campos do evento Cakto
  const data = asRecord(payload.data);
  const eventType = extractEventType(payload, data);
  const rawEmail = extractCustomerEmail(payload, data);
  const normalizedCustomerEmail = rawEmail ? normalizeEmail(rawEmail) : null;
  const providerSubscriptionId = extractProviderSubscriptionId(payload, data);
  const gatewayEventId = await extractGatewayEventId(
    payload,
    data,
    eventType,
    providerSubscriptionId,
    normalizedCustomerEmail,
  );

  // Evita persistir o segredo em texto plano no payload salvo em webhook_events
  const sanitizedPayload: JsonRecord = { ...payload };
  if ('secret' in sanitizedPayload) {
    delete sanitizedPayload.secret;
  }

  const receivedAtIso = new Date().toISOString();

  // 4. Registro idempotente em webhook_events (gateway_event_id UNIQUE)
  const { data: insertedEvent, error: eventInsertError } = await supabaseAdmin
    .from('webhook_events')
    .insert({
      gateway_event_id: gatewayEventId,
      event_type: eventType,
      payload: {
        provider: 'cakto',
        status: 'received',
        customer_email: normalizedCustomerEmail,
        raw: sanitizedPayload,
      },
      processed_at: receivedAtIso,
    })
    .select('id')
    .single();

  if (eventInsertError) {
    if (eventInsertError.code === '23505') {
      return jsonResponse({ ok: true, duplicate: true }, 200);
    }

    return jsonResponse(
      { ok: false, error: 'Erro ao registrar evento de webhook.' },
      500,
    );
  }

  const webhookEventId = String(insertedEvent.id);

  const updateEventAudit = async (status: string, details?: JsonRecord) => {
    await supabaseAdmin
      .from('webhook_events')
      .update({
        payload: {
          provider: 'cakto',
          status,
          customer_email: normalizedCustomerEmail,
          ...(details ? { details } : {}),
          raw: sanitizedPayload,
        },
        processed_at: new Date().toISOString(),
      })
      .eq('id', webhookEventId);
  };

  // 5. Localizar usuário em profiles pelo normalized_email
  if (!normalizedCustomerEmail) {
    await updateEventAudit('user_not_found', {
      reason: 'E-mail do cliente ausente no payload da Cakto.',
    });
    return jsonResponse({ ok: true, status: 'user_not_found' }, 200);
  }

  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('id, email, normalized_email')
    .eq('normalized_email', normalizedCustomerEmail)
    .maybeSingle();

  if (profileError) {
    await updateEventAudit('error', {
      reason: `Erro ao consultar profile: ${profileError.message}`,
    });
    return jsonResponse(
      { ok: false, error: 'Erro ao consultar conta do usuário.' },
      500,
    );
  }

  if (!profile?.id) {
    await updateEventAudit('user_not_found', {
      reason: 'Nenhuma conta cadastrada encontrada para o e-mail informado.',
    });
    return jsonResponse({ ok: true, status: 'user_not_found' }, 200);
  }

  const userId = String(profile.id);
  const nowIso = new Date().toISOString();

  // 6. Processamento por tipo de evento
  if (ACTIVATION_EVENTS.has(eventType)) {
    const { data: proPlan, error: proPlanError } = await supabaseAdmin
      .from('plans')
      .select('id, monthly_credits')
      .eq('slug', 'pro')
      .limit(1)
      .maybeSingle();

    if (proPlanError || !proPlan?.id) {
      await updateEventAudit('error', {
        reason: 'Plano Pro (slug=pro) não encontrado em public.plans.',
      });
      return jsonResponse(
        { ok: false, error: 'Plano Pro não configurado no banco de dados.' },
        500,
      );
    }

    const creditsToGrant =
      typeof proPlan.monthly_credits === 'number' && proPlan.monthly_credits > 0
        ? proPlan.monthly_credits
        : PRO_MONTHLY_CREDITS_FALLBACK;
    const periodEndIso = new Date(Date.now() + SUBSCRIPTION_PERIOD_MS).toISOString();

    const { data: existingSub, error: existingSubError } = await supabaseAdmin
      .from('subscriptions')
      .select('id')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingSubError) {
      await updateEventAudit('error', {
        reason: `Erro ao consultar assinatura: ${existingSubError.message}`,
      });
      return jsonResponse(
        { ok: false, error: 'Erro ao consultar assinatura do usuário.' },
        500,
      );
    }

    if (existingSub?.id) {
      const { error: subUpdateError } = await supabaseAdmin
        .from('subscriptions')
        .update({
          plan_id: proPlan.id,
          status: 'active',
          gateway_subscription_id: providerSubscriptionId,
          current_period_start: nowIso,
          current_period_end: periodEndIso,
          canceled_at: null,
          updated_at: nowIso,
        })
        .eq('id', existingSub.id);

      if (subUpdateError) {
        await updateEventAudit('error', {
          reason: `Erro ao atualizar assinatura: ${subUpdateError.message}`,
        });
        return jsonResponse(
          { ok: false, error: 'Erro ao atualizar assinatura para o plano Pro.' },
          500,
        );
      }
    } else {
      const { error: subInsertError } = await supabaseAdmin.from('subscriptions').insert({
        user_id: userId,
        plan_id: proPlan.id,
        status: 'active',
        gateway_subscription_id: providerSubscriptionId,
        current_period_start: nowIso,
        current_period_end: periodEndIso,
        canceled_at: null,
      });

      if (subInsertError) {
        await updateEventAudit('error', {
          reason: `Erro ao criar assinatura: ${subInsertError.message}`,
        });
        return jsonResponse(
          { ok: false, error: 'Erro ao criar assinatura do plano Pro.' },
          500,
        );
      }
    }

    // Credita 500 créditos na carteira do usuário + registra lançamento no ledger
    const { data: wallet, error: walletError } = await supabaseAdmin
      .from('credit_wallets')
      .select('balance')
      .eq('user_id', userId)
      .maybeSingle();

    if (walletError) {
      await updateEventAudit('error', {
        reason: `Erro ao consultar carteira de créditos: ${walletError.message}`,
      });
      return jsonResponse(
        { ok: false, error: 'Erro ao consultar carteira de créditos.' },
        500,
      );
    }

    const currentBalance = typeof wallet?.balance === 'number' ? wallet.balance : 0;
    const nextBalance = currentBalance + creditsToGrant;

    if (wallet) {
      const { error: walletUpdateError } = await supabaseAdmin
        .from('credit_wallets')
        .update({
          balance: nextBalance,
          monthly_quota: creditsToGrant,
          last_reset_at: nowIso,
          updated_at: nowIso,
        })
        .eq('user_id', userId);

      if (walletUpdateError) {
        await updateEventAudit('error', {
          reason: `Erro ao creditar carteira: ${walletUpdateError.message}`,
        });
        return jsonResponse(
          { ok: false, error: 'Erro ao creditar saldo na carteira.' },
          500,
        );
      }
    } else {
      const { error: walletInsertError } = await supabaseAdmin
        .from('credit_wallets')
        .insert({
          user_id: userId,
          balance: nextBalance,
          monthly_quota: creditsToGrant,
          last_reset_at: nowIso,
        });

      if (walletInsertError) {
        await updateEventAudit('error', {
          reason: `Erro ao criar carteira de créditos: ${walletInsertError.message}`,
        });
        return jsonResponse(
          { ok: false, error: 'Erro ao inicializar carteira de créditos.' },
          500,
        );
      }
    }

    const ledgerReason =
      eventType === 'subscription_renewed' ? 'pro_renewal' : 'subscription_credit';

    const { error: ledgerError } = await supabaseAdmin.from('credit_ledger').insert({
      user_id: userId,
      amount: creditsToGrant,
      reason: ledgerReason,
      reference_id: gatewayEventId,
    });

    if (ledgerError) {
      await updateEventAudit('error', {
        reason: `Créditos aplicados, mas falhou registro no ledger: ${ledgerError.message}`,
      });
      return jsonResponse(
        { ok: false, error: 'Erro ao registrar lançamento no extrato de créditos.' },
        500,
      );
    }

    await updateEventAudit('processed', {
      action: 'pro_activated_and_credited',
      user_id: userId,
      credits_granted: creditsToGrant,
      new_balance: nextBalance,
      gateway_subscription_id: providerSubscriptionId,
    });

    return jsonResponse({ ok: true }, 200);
  }

  if (DEACTIVATION_EVENTS.has(eventType)) {
    const nextStatus = eventType === 'subscription_overdue' ? 'past_due' : 'canceled';
    const updateData: Record<string, unknown> = {
      status: nextStatus,
      updated_at: nowIso,
    };

    if (nextStatus === 'canceled') {
      updateData.canceled_at = nowIso;
    }

    if (providerSubscriptionId) {
      updateData.gateway_subscription_id = providerSubscriptionId;
    }

    const { data: existingSub, error: existingSubError } = await supabaseAdmin
      .from('subscriptions')
      .select('id')
      .eq('user_id', userId)
      .order('updated_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingSubError) {
      await updateEventAudit('error', {
        reason: `Erro ao consultar assinatura para atualização de status: ${existingSubError.message}`,
      });
      return jsonResponse(
        { ok: false, error: 'Erro ao consultar assinatura do usuário.' },
        500,
      );
    }

    if (existingSub?.id) {
      const { error: subUpdateError } = await supabaseAdmin
        .from('subscriptions')
        .update(updateData)
        .eq('id', existingSub.id);

      if (subUpdateError) {
        await updateEventAudit('error', {
          reason: `Erro ao atualizar status da assinatura: ${subUpdateError.message}`,
        });
        return jsonResponse(
          { ok: false, error: 'Erro ao atualizar status da assinatura.' },
          500,
        );
      }
    }

    // Leads salvos no CRM nunca são excluídos ao cancelar/estornar assinatura.
    await updateEventAudit('processed', {
      action: 'subscription_status_updated',
      user_id: userId,
      subscription_status: nextStatus,
    });

    return jsonResponse({ ok: true }, 200);
  }

  await updateEventAudit('ignored', {
    user_id: userId,
    reason: `Tipo de evento não mapeado: ${eventType}`,
  });

  return jsonResponse({ ok: true }, 200);
};
