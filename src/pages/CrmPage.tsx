const stages = [
  { name: 'Novos', count: 0 },
  { name: 'Contatados', count: 0 },
  { name: 'Proposta enviada', count: 0 },
  { name: 'Fechados', count: 0 },
];

export function CrmPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-app-text">CRM Simplificado</h1>
        <p className="text-sm text-app-muted">
          Acompanhe seus leads salvos etapa por etapa. O contato com cada negócio é sempre manual,
          sem disparos automáticos de WhatsApp.
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stages.map((stage) => (
          <div
            key={stage.name}
            className="flex min-h-56 flex-col rounded-xl border border-app-border bg-app-surface p-4"
          >
            <div className="flex items-center justify-between border-b border-app-border pb-3">
              <h2 className="text-sm font-semibold text-app-text">{stage.name}</h2>
              <span className="rounded-full border border-app-border bg-app-bg px-2 py-0.5 text-xs font-medium text-app-muted">
                {stage.count}
              </span>
            </div>
            <div className="flex flex-1 items-center justify-center py-8 text-center">
              <p className="text-xs text-app-muted">Nenhum lead nesta etapa</p>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
