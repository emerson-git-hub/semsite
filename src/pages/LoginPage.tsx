import { useCallback, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { TurnstileWidget } from '../components/TurnstileWidget';
import { useAuth } from '../contexts/AuthContext';
import { isSupabaseConfigured, supabase } from '../lib/supabase';

interface VerifyTurnstileResponse {
  ok: boolean;
  error?: string;
}

type AuthStep = 'idle' | 'verifying' | 'redirecting';

function GoogleIcon() {
  return (
    <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47a5.54 5.54 0 0 1-2.4 3.63v3.02h3.88c2.27-2.09 3.54-5.17 3.54-8.89Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.91l-3.88-3.02c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.12A12 12 0 0 0 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.27A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.27V6.61H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.12Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.78c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.12c.95-2.84 3.6-4.95 6.72-4.95Z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { user, loading } = useAuth();
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const [step, setStep] = useState<AuthStep>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const turnstileSiteKey = (import.meta.env.VITE_TURNSTILE_SITE_KEY ?? '').trim();

  const handleTurnstileVerify = useCallback((token: string) => {
    setTurnstileToken(token);
    setErrorMessage(null);
  }, []);

  const handleTurnstileExpire = useCallback(() => {
    setTurnstileToken(null);
    setResetKey((prev) => prev + 1);
    setErrorMessage('A verificação de segurança expirou. Conclua novamente para continuar.');
  }, []);

  const handleTurnstileError = useCallback(() => {
    setTurnstileToken(null);
    setErrorMessage('Não foi possível concluir a verificação de segurança. Tente novamente.');
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div
          className="flex items-center gap-3 rounded-xl border border-app-border bg-app-surface px-5 py-4 text-sm font-medium text-app-muted shadow-xs"
          role="status"
          aria-live="polite"
        >
          <span
            className="h-4 w-4 animate-spin rounded-full border-2 border-app-border border-t-app-text"
            aria-hidden="true"
          />
          <span>Verificando sua sessão...</span>
        </div>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/buscar" replace />;
  }

  const resetTurnstile = () => {
    setTurnstileToken(null);
    setResetKey((prev) => prev + 1);
  };

  const handleGoogleLogin = async () => {
    setErrorMessage(null);

    if (!isSupabaseConfigured) {
      setErrorMessage(
        'Autenticação indisponível: configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY.',
      );
      return;
    }

    if (!turnstileSiteKey) {
      setErrorMessage(
        'Verificação anti-bot indisponível: configure VITE_TURNSTILE_SITE_KEY para entrar.',
      );
      return;
    }

    if (!turnstileToken) {
      setErrorMessage(
        'Conclua a verificação de segurança acima antes de continuar com o Google.',
      );
      return;
    }

    setStep('verifying');

    try {
      const response = await fetch('/api/auth/verify-turnstile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token: turnstileToken }),
      });

      let data: VerifyTurnstileResponse | null = null;
      try {
        data = (await response.json()) as VerifyTurnstileResponse;
      } catch {
        data = null;
      }

      if (!response.ok || !data?.ok) {
        setErrorMessage(
          data?.error || 'Não foi possível validar a verificação de segurança. Tente novamente.',
        );
        resetTurnstile();
        setStep('idle');
        return;
      }

      setStep('redirecting');

      const { error: oauthError } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/buscar`,
        },
      });

      if (oauthError) {
        setErrorMessage(
          oauthError.message || 'Falha ao iniciar a autenticação com o Google. Tente novamente.',
        );
        resetTurnstile();
        setStep('idle');
      }
    } catch {
      setErrorMessage(
        'Erro de conexão ao verificar segurança. Verifique sua internet e tente novamente.',
      );
      resetTurnstile();
      setStep('idle');
    }
  };

  const isBusy = step !== 'idle';
  const isDisabled = isBusy || !turnstileSiteKey || !isSupabaseConfigured;

  const buttonLabel =
    step === 'verifying'
      ? 'Verificando segurança...'
      : step === 'redirecting'
        ? 'Redirecionando para o Google...'
        : 'Continuar com Google';

  return (
    <div className="mx-auto flex min-h-[70vh] max-w-md flex-col justify-center py-6">
      <div className="rounded-2xl border border-app-border bg-app-surface p-7 shadow-xs sm:p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-app-text text-sm font-bold text-white">
              S
            </span>
            <span className="text-xl font-bold tracking-tight text-app-text">SemSite</span>
          </div>

          <h1 className="mt-5 text-2xl font-bold tracking-tight text-app-text">
            Acesse sua conta
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-app-muted">
            Encontre negócios locais sem site e gerencie seu funil comercial em um só lugar.
          </p>
        </div>

        <div className="mt-6 space-y-5">
          {!isSupabaseConfigured && (
            <div
              className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800"
              role="alert"
            >
              Configuração pendente: as variáveis públicas do Supabase não foram definidas neste
              ambiente.
            </div>
          )}

          {turnstileSiteKey ? (
            <div className="rounded-xl border border-app-border bg-app-bg px-3 py-3.5">
              <TurnstileWidget
                siteKey={turnstileSiteKey}
                onVerify={handleTurnstileVerify}
                onExpire={handleTurnstileExpire}
                onError={handleTurnstileError}
                resetKey={resetKey}
              />
            </div>
          ) : (
            <div
              className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800"
              role="alert"
            >
              Verificação de segurança não configurada: defina{' '}
              <code className="font-mono font-semibold">VITE_TURNSTILE_SITE_KEY</code> para
              habilitar o login.
            </div>
          )}

          {errorMessage && (
            <div
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-700"
              role="alert"
            >
              {errorMessage}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleGoogleLogin()}
            disabled={isDisabled}
            className={`flex w-full items-center justify-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
              isDisabled
                ? 'cursor-not-allowed border-app-border bg-app-bg text-app-muted'
                : 'cursor-pointer border-app-border bg-app-surface text-app-text shadow-xs hover:bg-app-bg'
            }`}
          >
            {isBusy ? (
              <span
                className="h-4 w-4 animate-spin rounded-full border-2 border-app-border border-t-app-text"
                aria-hidden="true"
              />
            ) : (
              <GoogleIcon />
            )}
            <span>{buttonLabel}</span>
          </button>

          <p className="text-center text-xs leading-relaxed text-app-muted">
            Ao continuar, você concorda com os{' '}
            <Link
              to="/termos"
              className="font-medium text-app-text underline decoration-app-border underline-offset-2 transition-colors hover:text-app-accent hover:decoration-app-accent focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-accent"
            >
              Termos de Uso
            </Link>{' '}
            e a{' '}
            <Link
              to="/privacidade"
              className="font-medium text-app-text underline decoration-app-border underline-offset-2 transition-colors hover:text-app-accent hover:decoration-app-accent focus-visible:rounded-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-app-accent"
            >
              Política de Privacidade
            </Link>{' '}
            do SemSite.
          </p>
        </div>
      </div>
    </div>
  );
}
