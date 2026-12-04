import { Link } from 'react-router-dom';

const features = [
  {
    title: 'Busca local focada',
    description:
      'Encontre empresas locais no Brasil que ainda não possuem site próprio por nicho e cidade.',
  },
  {
    title: 'CRM simplificado',
    description:
      'Organize leads prospectados em um funil direto ao ponto, sem planilhas espalhadas.',
  },
  {
    title: 'Abordagem ética e manual',
    description:
      'Sem disparos automáticos ou spam no WhatsApp. Você controla cada contato com qualidade.',
  },
];

export function LandingPage() {
  return (
    <div className="space-y-12 py-4">
      <section className="rounded-2xl border border-app-border bg-app-surface p-8 sm:p-12">
        <div className="max-w-2xl space-y-5">
          <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-3 py-1 text-xs font-medium text-app-muted">
            Para criadores de sites no Brasil
          </span>
          <h1 className="text-3xl font-bold tracking-tight text-app-text sm:text-4xl">
            Encontre negócios locais sem site e gerencie sua prospecção em um só lugar.
          </h1>
          <p className="text-base leading-relaxed text-app-muted">
            O SemSite combina busca de estabelecimentos locais sem presença web com um CRM
            enxuto para você transformar oportunidades em clientes recorrentes.
          </p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/login"
              className="rounded-lg bg-app-text px-5 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90"
            >
              Começar grátis (5 leads)
            </Link>
            <Link
              to="/plano"
              className="rounded-lg border border-app-border bg-app-surface px-5 py-2.5 text-sm font-medium text-app-text transition-colors hover:bg-app-bg"
            >
              Ver planos
            </Link>
          </div>
        </div>
      </section>

      <section className="grid gap-4 md:grid-cols-3">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-xl border border-app-border bg-app-surface p-6"
          >
            <h2 className="text-base font-semibold text-app-text">{feature.title}</h2>
            <p className="mt-2 text-sm leading-relaxed text-app-muted">{feature.description}</p>
          </div>
        ))}
      </section>

      <section className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-app-border bg-app-surface p-6">
          <p className="text-sm font-medium text-app-muted">Plano Grátis</p>
          <p className="mt-2 text-2xl font-bold text-app-text">R$ 0</p>
          <p className="mt-2 text-sm text-app-muted">
            Até 5 leads únicos para testar a prospecção local e o CRM simplificado.
          </p>
        </div>
        <div className="rounded-xl border border-app-border bg-app-surface p-6">
          <p className="text-sm font-medium text-app-muted">Plano Pro</p>
          <p className="mt-2 text-2xl font-bold text-app-text">R$ 49,90/mês</p>
          <p className="mt-2 text-sm text-app-muted">
            Até 500 leads para escalar sua captação mensal com assinatura via Cakto.
          </p>
        </div>
      </section>
    </div>
  );
}
