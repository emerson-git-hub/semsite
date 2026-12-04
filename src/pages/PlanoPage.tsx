export function PlanoPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-app-text">Plano e Assinatura</h1>
        <p className="text-sm text-app-muted">
          Acompanhe seu limite de leads e faça upgrade quando precisar prospectar em maior volume.
        </p>
      </div>

      <section className="rounded-xl border border-app-border bg-app-surface p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-app-muted">
              Plano atual
            </p>
            <p className="mt-1 text-lg font-semibold text-app-text">Grátis — 0 de 5 leads únicos</p>
          </div>
          <span className="inline-flex w-fit items-center rounded-full border border-app-border bg-app-bg px-3 py-1 text-xs font-medium text-app-muted">
            Status: Pré-configuração
          </span>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-app-border bg-app-surface p-6">
          <div>
            <h2 className="text-lg font-semibold text-app-text">Grátis</h2>
            <p className="mt-2 text-3xl font-bold text-app-text">R$ 0</p>
            <ul className="mt-4 space-y-2 text-sm text-app-muted">
              <li>• 5 leads únicos</li>
              <li>• Busca de negócios locais sem site</li>
              <li>• CRM simplificado integrado</li>
            </ul>
          </div>
          <div className="mt-6">
            <span className="inline-flex w-full justify-center rounded-lg border border-app-border bg-app-bg px-4 py-2 text-sm font-medium text-app-muted">
              Plano padrão inicial
            </span>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-app-text bg-app-surface p-6">
          <div>
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-app-text">Pro</h2>
              <span className="rounded-full bg-app-text px-2.5 py-0.5 text-xs font-medium text-white">
                Recomendado
              </span>
            </div>
            <p className="mt-2 text-3xl font-bold text-app-text">
              R$ 49,90<span className="text-sm font-normal text-app-muted">/mês</span>
            </p>
            <ul className="mt-4 space-y-2 text-sm text-app-muted">
              <li>• 500 leads para prospecção</li>
              <li>• Busca de negócios locais sem site</li>
              <li>• CRM simplificado com gestão completa</li>
              <li>• Assinatura processada pela Cakto</li>
            </ul>
          </div>
          <div className="mt-6">
            <button
              type="button"
              disabled
              className="w-full cursor-not-allowed rounded-lg border border-app-border bg-app-bg px-4 py-2 text-sm font-medium text-app-muted"
            >
              Assinar Plano Pro (em breve)
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
