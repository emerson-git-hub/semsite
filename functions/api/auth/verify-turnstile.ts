interface Env {
  TURNSTILE_SECRET_KEY?: string;
}

interface VerifyTurnstileRequestBody {
  token?: unknown;
}

interface TurnstileSiteVerifyResponse {
  success?: boolean;
  'error-codes'?: string[];
}

type VerifyTurnstileResponse =
  | { ok: true }
  | { ok: false; error: string };

const TURNSTILE_VERIFY_URL =
  'https://challenges.cloudflare.com/turnstile/v0/siteverify';

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store',
} as const;

function jsonResponse(
  payload: VerifyTurnstileResponse,
  status: number,
): Response {
  return new Response(JSON.stringify(payload), {
    status,
    headers: JSON_HEADERS,
  });
}

export const onRequestPost: PagesFunction<Env> = async ({ request, env }) => {
  let rawBody: unknown;

  try {
    rawBody = await request.json();
  } catch {
    return jsonResponse(
      { ok: false, error: 'Token de verificação ausente ou inválido.' },
      400,
    );
  }

  const parsedBody: VerifyTurnstileRequestBody =
    typeof rawBody === 'object' && rawBody !== null && !Array.isArray(rawBody)
      ? (rawBody as VerifyTurnstileRequestBody)
      : {};

  const token =
    typeof parsedBody.token === 'string' ? parsedBody.token.trim() : '';

  if (!token) {
    return jsonResponse(
      { ok: false, error: 'Token de verificação ausente ou inválido.' },
      400,
    );
  }

  const secretKey = env.TURNSTILE_SECRET_KEY?.trim();
  if (!secretKey) {
    return jsonResponse(
      {
        ok: false,
        error: 'Configuração de verificação indisponível no servidor.',
      },
      500,
    );
  }

  const formData = new URLSearchParams();
  formData.set('secret', secretKey);
  formData.set('response', token);

  const remoteIp = request.headers.get('CF-Connecting-IP')?.trim();
  if (remoteIp) {
    formData.set('remoteip', remoteIp);
  }

  let verifyResponse: Response;
  try {
    verifyResponse = await fetch(TURNSTILE_VERIFY_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    });
  } catch {
    return jsonResponse(
      {
        ok: false,
        error:
          'Não foi possível validar a verificação de segurança no momento. Tente novamente.',
      },
      502,
    );
  }

  if (!verifyResponse.ok) {
    return jsonResponse(
      {
        ok: false,
        error:
          'Não foi possível validar a verificação de segurança no momento. Tente novamente.',
      },
      502,
    );
  }

  let data: TurnstileSiteVerifyResponse;
  try {
    const json: unknown = await verifyResponse.json();
    data =
      typeof json === 'object' && json !== null && !Array.isArray(json)
        ? (json as TurnstileSiteVerifyResponse)
        : {};
  } catch {
    return jsonResponse(
      {
        ok: false,
        error:
          'Não foi possível validar a verificação de segurança no momento. Tente novamente.',
      },
      502,
    );
  }

  if (data.success === true) {
    return jsonResponse({ ok: true }, 200);
  }

  return jsonResponse(
    {
      ok: false,
      error: 'Falha na verificação de segurança. Tente novamente.',
    },
    400,
  );
};
