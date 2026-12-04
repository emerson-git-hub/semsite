import { useEffect, useRef, useState } from 'react';

const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';

interface TurnstileRenderOptions {
  sitekey: string;
  theme?: 'light' | 'auto';
  language?: string;
  size?: 'normal' | 'compact' | 'flexible';
  callback?: (token: string) => void;
  'expired-callback'?: () => void;
  'error-callback'?: (errorCode?: string) => void;
}

interface TurnstileApi {
  render: (container: HTMLElement | string, options: TurnstileRenderOptions) => string;
  reset: (widgetId?: string) => void;
  remove: (widgetId: string) => void;
  getResponse: (widgetId?: string) => string | undefined;
}

declare global {
  interface Window {
    turnstile?: TurnstileApi;
  }
}

let turnstileScriptPromise: Promise<TurnstileApi> | null = null;

function loadTurnstileScript(): Promise<TurnstileApi> {
  if (typeof window === 'undefined') {
    return Promise.reject(new Error('Cloudflare Turnstile só pode ser carregado no navegador.'));
  }

  if (window.turnstile) {
    return Promise.resolve(window.turnstile);
  }

  if (turnstileScriptPromise) {
    return turnstileScriptPromise;
  }

  turnstileScriptPromise = new Promise<TurnstileApi>((resolve, reject) => {
    const resolveIfReady = () => {
      if (window.turnstile) {
        resolve(window.turnstile);
        return true;
      }
      return false;
    };

    const existingScript = document.querySelector<HTMLScriptElement>(
      'script[data-turnstile-script="true"], script[src^="https://challenges.cloudflare.com/turnstile/v0/api.js"]',
    );

    const handleLoad = () => {
      if (resolveIfReady()) {
        return;
      }
      turnstileScriptPromise = null;
      reject(new Error('API do Cloudflare Turnstile indisponível após o carregamento do script.'));
    };

    const handleError = () => {
      turnstileScriptPromise = null;
      reject(new Error('Falha ao carregar o script do Cloudflare Turnstile.'));
    };

    if (existingScript) {
      if (resolveIfReady()) {
        return;
      }
      existingScript.addEventListener('load', handleLoad, { once: true });
      existingScript.addEventListener('error', handleError, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = TURNSTILE_SCRIPT_SRC;
    script.async = true;
    script.defer = true;
    script.dataset.turnstileScript = 'true';
    script.addEventListener('load', handleLoad, { once: true });
    script.addEventListener('error', handleError, { once: true });
    document.head.appendChild(script);
  });

  return turnstileScriptPromise;
}

export interface TurnstileWidgetProps {
  siteKey: string;
  onVerify: (token: string) => void;
  onExpire?: () => void;
  onError?: (errorCode?: string) => void;
  resetKey?: number;
  className?: string;
}

export function TurnstileWidget({
  siteKey,
  onVerify,
  onExpire,
  onError,
  resetKey = 0,
  className = '',
}: TurnstileWidgetProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const widgetIdRef = useRef<string | null>(null);
  const previousResetKeyRef = useRef<number>(resetKey);

  const onVerifyRef = useRef(onVerify);
  const onExpireRef = useRef(onExpire);
  const onErrorRef = useRef(onError);

  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    onVerifyRef.current = onVerify;
  }, [onVerify]);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  useEffect(() => {
    if (!siteKey) {
      return;
    }

    let cancelled = false;

    const mountWidget = async () => {
      setStatus('loading');

      try {
        const turnstile = await loadTurnstileScript();

        if (cancelled || !containerRef.current) {
          return;
        }

        if (widgetIdRef.current) {
          try {
            turnstile.remove(widgetIdRef.current);
          } catch {
            // Ignora se o widget já foi removido
          }
          widgetIdRef.current = null;
        }

        const widgetId = turnstile.render(containerRef.current, {
          sitekey: siteKey,
          theme: 'light',
          language: 'pt-br',
          callback: (token: string) => {
            onVerifyRef.current(token);
          },
          'expired-callback': () => {
            onExpireRef.current?.();
          },
          'error-callback': (errorCode?: string) => {
            onErrorRef.current?.(errorCode);
          },
        });

        widgetIdRef.current = widgetId;
        setStatus('ready');
      } catch {
        if (!cancelled) {
          setStatus('error');
          onErrorRef.current?.('script-load-error');
        }
      }
    };

    void mountWidget();

    return () => {
      cancelled = true;
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch {
          // Ignora erro de remoção durante unmount
        }
        widgetIdRef.current = null;
      }
    };
  }, [siteKey]);

  useEffect(() => {
    if (previousResetKeyRef.current === resetKey) {
      return;
    }
    previousResetKeyRef.current = resetKey;

    if (widgetIdRef.current && window.turnstile) {
      try {
        window.turnstile.reset(widgetIdRef.current);
      } catch {
        // Ignora caso o widget ainda não esteja pronto para reset
      }
    }
  }, [resetKey]);

  return (
    <div
      className={`relative flex min-h-[65px] w-full flex-col items-center justify-center ${className}`}
    >
      {status === 'loading' && (
        <div
          className="absolute inset-0 flex items-center justify-center gap-2 rounded-lg border border-app-border bg-app-surface px-4 text-xs text-app-muted"
          role="status"
          aria-live="polite"
        >
          <span
            className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-app-border border-t-app-text"
            aria-hidden="true"
          />
          <span>Carregando verificação de segurança...</span>
        </div>
      )}

      {status === 'error' ? (
        <div
          className="w-full max-w-[300px] rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-center text-xs text-red-700"
          role="alert"
        >
          Não foi possível carregar o desafio anti-bot. Recarregue a página para tentar novamente.
        </div>
      ) : (
        <div ref={containerRef} className="flex min-h-[65px] items-center justify-center" />
      )}
    </div>
  );
}
