export function LoginPage() {
  return (
    <div className="mx-auto max-w-md py-8">
      <div className="rounded-2xl border border-app-border bg-app-surface p-8">
        <div className="space-y-2 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-app-text">Entrar no SemSite</h1>
          <p className="text-sm text-app-muted">
            Acesse sua conta com o Google para prospectar negócios locais e gerenciar seu CRM.
          </p>
        </div>

        <div className="mt-6 space-y-4">
          <button
            type="button"
            disabled
            className="flex w-full cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-app-border bg-app-bg px-4 py-2.5 text-sm font-medium text-app-muted"
          >
            Continuar com Google (em breve)
          </button>

          <p className="text-center text-xs text-app-muted">
            Autenticação via Supabase Auth (Google OAuth) e proteção Cloudflare Turnstile serão
            conectadas nas próximas etapas.
          </p>
        </div>
      </div>
    </div>
  );
}
