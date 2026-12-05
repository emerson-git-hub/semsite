import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface StepItem {
  number: string;
  title: string;
  description: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

const HOW_IT_WORKS_STEPS: readonly StepItem[] = [
  {
    number: '1',
    title: 'Busque por nicho e cidade',
    description:
      'Escolha o segmento e a cidade no Brasil para encontrar empresas locais que ainda não possuem site próprio.',
  },
  {
    number: '2',
    title: 'Veja o Score e salve no CRM',
    description:
      'Cada lead novo chega avaliado de 0 a 100 e entra automaticamente no seu funil, sem cobrança por duplicados.',
  },
  {
    number: '3',
    title: 'Aborde manualmente no WhatsApp',
    description:
      'Acompanhe follow-ups no Kanban e abra conversas 100% manuais, protegendo seu número e sem robôs ou spam.',
  },
];

const FREE_PLAN_ITEMS = [
  '5 créditos grátis ao criar a conta',
  'Busca com detecção de Instagram e Linktree',
  'Score de Oportunidade (0 a 100) com motivos',
  'CRM Kanban simplificado e exportação CSV',
  'Abordagem 100% manual no WhatsApp',
] as const;

const PRO_PLAN_ITEMS = [
  '500 créditos por mês com renovação automática',
  'Deduplicação automática (zero cobrança repetida)',
  'Busca paginada com detecção de redes sociais',
  'CRM Kanban completo com follow-up e CSV',
  'Assinatura via Cakto com cancelamento sem multa',
] as const;

const FAQ_ITEMS: readonly FaqItem[] = [
  {
    question: 'Como funcionam os créditos?',
    answer:
      'Você recebe 5 créditos grátis no cadastro para testar a plataforma. Cada lead novo e único entregue consome 1 crédito. No plano Pro (R$ 49,90/mês), sua conta recebe 500 créditos por mês.',
  },
  {
    question: 'O SemSite envia mensagens automáticas no WhatsApp?',
    answer:
      'Não. Todo contato é 100% manual. O SemSite nunca realiza disparos automáticos, envio em massa, automação ou spam no WhatsApp.',
  },
  {
    question: 'Cobram por lead repetido que já tenho no CRM?',
    answer:
      'Não. A deduplicação automática identifica negócios que já estão salvos no seu CRM e impede qualquer cobrança duplicada de créditos.',
  },
  {
    question: 'Como funciona o cancelamento do plano Pro?',
    answer:
      'Você pode cancelar quando quiser diretamente pela Cakto, sem multa ou fidelidade, mantendo todos os leads, anotações e histórico já salvos no seu CRM.',
  },
];

const PREVIEW_SCORE_FACTORS = [
  '+40 Sem site próprio',
  '+20 Telefone',
  '+15 Nota 4,9',
  '+15 168 avaliações',
  '+10 Endereço completo',
] as const;

function CheckIcon({ accent = false }: { accent?: boolean }) {
  return (
    <svg
      className={`mt-1 h-4 w-4 shrink-0 ${accent ? 'text-app-accent' : 'text-emerald-600'}`}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M16.704 5.29a1 1 0 0 1 .006 1.414l-7.25 7.3a1 1 0 0 1-1.42 0L4.29 10.25a1 1 0 1 1 1.42-1.41l3.04 3.06 6.54-6.59a1 1 0 0 1 1.414-.02Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      className="h-4 w-4 shrink-0"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M3 10a.75.75 0 0 1 .75-.75h10.638l-3.96-3.96a.75.75 0 1 1 1.06-1.06l5.25 5.25a.75.75 0 0 1 0 1.06l-5.25 5.25a.75.75 0 1 1-1.06-1.06l3.96-3.96H3.75A.75.75 0 0 1 3 10Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ChevronDownIcon() {
  return (
    <svg
      className="faq-chevron h-5 w-5 shrink-0 text-app-muted transition-transform duration-200 ease-out"
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.22 8.22a.75.75 0 0 1 1.06 0L10 11.94l3.72-3.72a.75.75 0 1 1 1.06 1.06l-4.25 4.25a.75.75 0 0 1-1.06 0L5.22 9.28a.75.75 0 0 1 0-1.06Z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function ExternalLinkIcon() {
  return (
    <svg
      className="h-3.5 w-3.5 shrink-0"
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M12.5 3.5h4v4" />
      <path d="M8.5 11.5 16.5 3.5" />
      <path d="M15 11v4a1.5 1.5 0 0 1-1.5 1.5h-8A1.5 1.5 0 0 1 4 15V7a1.5 1.5 0 0 1 1.5-1.5H9" />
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

export function LandingPage() {
  const { user, profile, credits } = useAuth();

  const isAuthenticated = Boolean(user);
  const firstName =
    profile?.full_name?.trim().split(/\s+/)[0] ||
    (typeof user?.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim().split(/\s+/)[0]
      : '');

  return (
    <div className="space-y-20 pb-8 sm:space-y-28">
      {/* Barra compacta e integrada para usuários já autenticados */}
      {isAuthenticated && (
        <section
          aria-label="Acesso rápido ao painel"
          className="flex flex-col justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-4 py-3 sm:flex-row sm:items-center sm:px-5"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="font-medium text-app-text">
              Sessão ativa{firstName ? `, ${firstName}` : ''}
            </span>
            {credits !== null && (
              <>
                <span className="text-app-border" aria-hidden="true">
                  /
                </span>
                <span className="font-semibold tabular-nums text-app-muted">
                  ⚡ {credits === 1 ? '1 crédito disponível' : `${credits} créditos disponíveis`}
                </span>
              </>
            )}
          </div>

          <Link
            to="/buscar"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-app-accent px-4 py-2 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-app-accent-hover"
          >
            <span>Abrir painel</span>
            <ArrowRightIcon />
          </Link>
        </section>
      )}

      {/* Hero aberto direto no canvas #F8FAFC + Prévia realista do produto */}
      <section className="pt-4 sm:pt-8">
        <div className="mx-auto max-w-4xl text-center">
          <h1 className="text-4xl font-bold tracking-[-0.035em] text-app-text sm:text-5xl lg:text-[3.5rem] lg:leading-[1.06]">
            Encontre negócios locais sem site próprio, inclusive quem usa só Instagram ou Linktree.
          </h1>

          <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-app-muted sm:text-lg">
            Busque por nicho e cidade, priorize cada empresa pelo Score de Oportunidade e gerencie
            suas vendas no CRM com abordagem 100% manual.
          </p>

          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Link
              to={isAuthenticated ? '/buscar' : '/login'}
              className="inline-flex items-center gap-2 rounded-lg bg-app-accent px-6 py-3 text-sm font-semibold text-white transition-[background-color,transform] duration-150 ease-out hover:bg-app-accent-hover active:scale-[0.99]"
            >
              <span>{isAuthenticated ? 'Abrir painel' : 'Começar grátis (5 créditos)'}</span>
              <ArrowRightIcon />
            </Link>

            <a
              href="#como-funciona"
              className="inline-flex items-center justify-center rounded-lg border border-app-border bg-app-surface px-6 py-3 text-sm font-semibold text-app-text transition-[background-color,border-color] duration-150 ease-out hover:border-slate-300 hover:bg-white"
            >
              Ver como funciona
            </a>
          </div>
        </div>

        {/* Prévia visual realista da interface de busca do SemSite */}
        <div
          className="mx-auto mt-12 max-w-5xl overflow-hidden rounded-2xl border border-app-border bg-app-surface shadow-[0_24px_48px_-24px_rgba(15,23,42,0.12)] sm:mt-14"
          aria-label="Prévia da interface de busca de leads do SemSite"
        >
          {/* Barra superior simulada da busca */}
          <div className="flex flex-col justify-between gap-3 border-b border-app-border bg-app-bg px-4 py-3.5 sm:flex-row sm:items-center sm:px-6">
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="hidden items-center gap-1.5 pr-2 sm:inline-flex" aria-hidden="true">
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
                <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
              </span>
              <span className="font-semibold text-app-text">Clínica odontológica</span>
              <span className="text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-app-muted">Campinas, SP</span>
              <span className="text-slate-400" aria-hidden="true">
                ·
              </span>
              <span className="text-app-muted">Apenas negócios sem site</span>
            </div>

            <div className="text-sm font-medium tabular-nums text-app-muted">
              5 novos leads salvos no CRM
            </div>
          </div>

          {/* Lead em destaque com Score 100/100 e selo Sem site próprio */}
          <div className="p-5 sm:p-7">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
              <div className="min-w-0 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-800">
                    Sem site próprio
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-app-accent">
                    <span>instagram.com/clinicasorriso</span>
                    <ExternalLinkIcon />
                  </span>
                </div>

                <div>
                  <p className="text-lg font-bold tracking-tight text-app-text">
                    Clínica Sorriso Centro
                  </p>
                  <p className="mt-0.5 text-sm text-app-muted">
                    Clínica odontológica · Cambuí, Campinas - SP
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-sm text-app-muted">
                  <span className="inline-flex items-center gap-1 font-medium tabular-nums text-app-text">
                    <StarIcon />
                    <span>4,9</span>
                    <span className="font-normal text-app-muted">(168 avaliações)</span>
                  </span>
                  <span className="tabular-nums">(19) 99812-4410</span>
                  <span>Av. Júlio de Mesquita, 840</span>
                </div>
              </div>

              {/* Bloco de Score 100/100 */}
              <div className="flex shrink-0 items-center gap-4 border-t border-app-border pt-4 sm:flex-col sm:items-end sm:gap-1.5 sm:border-t-0 sm:pt-0">
                <div className="text-left sm:text-right">
                  <p className="text-xs font-medium text-app-muted">Score de Oportunidade</p>
                  <p className="text-2xl font-bold tracking-tight tabular-nums text-emerald-700">
                    100/100
                  </p>
                </div>
                <div
                  className="h-2 w-28 overflow-hidden rounded-full bg-slate-100"
                  aria-hidden="true"
                >
                  <div className="h-full w-full rounded-full bg-emerald-600" />
                </div>
              </div>
            </div>

            {/* Motivos do Score */}
            <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-app-border pt-4 text-xs font-medium tabular-nums text-app-muted">
              {PREVIEW_SCORE_FACTORS.map((factor) => (
                <span key={factor} className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-600" aria-hidden="true" />
                  <span>{factor}</span>
                </span>
              ))}
            </div>

            {/* Ações reais do produto */}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-app-border pt-4">
              <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-app-border bg-app-bg px-3 py-1.5 text-app-text">
                  <span>Abrir no Maps</span>
                  <ExternalLinkIcon />
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-emerald-800">
                  <span>WhatsApp (manual)</span>
                  <ExternalLinkIcon />
                </span>
              </div>

              <span className="text-xs font-medium text-app-muted">
                Salvo no CRM · Etapa: <strong className="font-semibold text-app-text">Novo</strong>
              </span>
            </div>
          </div>

          {/* Segundo lead parcialmente recolhido para reforçar lista real */}
          <div className="flex flex-col justify-between gap-3 border-t border-app-border bg-app-bg/60 px-5 py-4 opacity-80 sm:flex-row sm:items-center sm:px-7">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
              <span className="font-semibold text-app-text">Odonto Vida Cambuí</span>
              <span className="inline-flex items-center rounded-md border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800">
                Sem site próprio
              </span>
              <span className="text-xs text-app-muted">linktr.ee/odontovida · 4,7 ★ (64)</span>
            </div>
            <span className="text-sm font-bold tabular-nums text-emerald-700">Score 85/100</span>
          </div>
        </div>
      </section>

      {/* Como funciona — Fluxo horizontal aberto sem caixas repetidas */}
      <section id="como-funciona" className="scroll-mt-20 space-y-10">
        <div className="max-w-2xl space-y-2.5">
          <h2 className="text-2xl font-bold tracking-[-0.025em] text-app-text sm:text-3xl">
            Do filtro local ao cliente fechado em 3 passos
          </h2>
          <p className="text-base leading-relaxed text-app-muted">
            Um fluxo direto para quem vende sites para negócios locais, sem planilhas soltas e sem
            automação invasiva.
          </p>
        </div>

        <ol className="grid gap-8 border-t border-app-border pt-8 md:grid-cols-3 md:gap-0 md:divide-x md:divide-app-border">
          {HOW_IT_WORKS_STEPS.map((step, index) => (
            <li
              key={step.number}
              className={`space-y-3 ${
                index === 0 ? 'md:pr-8' : index === 1 ? 'md:px-8' : 'md:pl-8'
              }`}
            >
              <span className="block text-sm font-bold tabular-nums text-app-accent">
                Passo {step.number}
              </span>
              <h3 className="text-base font-bold text-app-text">{step.title}</h3>
              <p className="text-base leading-relaxed text-app-muted">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Diferenciais — Matriz estrutural única em #FFFFFF com divisores 1px e micro-visuais */}
      <section className="space-y-10" aria-labelledby="diferenciais-heading">
        <div className="max-w-2xl space-y-2.5">
          <h2
            id="diferenciais-heading"
            className="text-2xl font-bold tracking-[-0.025em] text-app-text sm:text-3xl"
          >
            Feito para quem vende sites de verdade
          </h2>
          <p className="text-base leading-relaxed text-app-muted">
            Cada detalhe ajuda você a separar empresas prontas para comprar de contatos frios.
          </p>
        </div>

        <div className="overflow-hidden rounded-2xl border border-app-border bg-app-surface">
          <div className="grid grid-cols-1 divide-y divide-app-border md:grid-cols-2 md:divide-y-0">
            {/* Quadrante 1: Detecção de redes sociais e Linktree */}
            <article className="flex flex-col justify-between gap-6 border-app-border p-6 sm:p-8 md:border-r md:border-b">
              <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-app-muted">
                <span className="rounded-md bg-app-bg px-2.5 py-1 text-app-text">
                  instagram.com/empresa
                </span>
                <span aria-hidden="true">→</span>
                <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
                  Sem site próprio (+40 pts)
                </span>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-bold text-app-text">
                  Detecta Instagram, Linktree e cardápios terceiros
                </h3>
                <p className="text-base leading-relaxed text-app-muted">
                  Empresas que dependem só de redes sociais ou agregadores entram no filtro de sem
                  site próprio, revelando oportunidades que outras buscas ignoram.
                </p>
              </div>
            </article>

            {/* Quadrante 2: Score de Oportunidade */}
            <article className="flex flex-col justify-between gap-6 border-app-border p-6 sm:p-8 md:border-b">
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-semibold tabular-nums">
                  <span className="text-app-muted">Prioridade automática</span>
                  <span className="text-emerald-700">100/100</span>
                </div>
                <div className="grid grid-cols-10 gap-1" aria-hidden="true">
                  <span className="col-span-4 h-2 rounded-full bg-emerald-600" />
                  <span className="col-span-2 h-2 rounded-full bg-emerald-500" />
                  <span className="col-span-2 h-2 rounded-full bg-app-accent" />
                  <span className="col-span-2 h-2 rounded-full bg-blue-300" />
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-bold text-app-text">
                  Score de Oportunidade de 0 a 100
                </h3>
                <p className="text-base leading-relaxed text-app-muted">
                  Pontua presença digital, telefone, nota média e volume de avaliações para você
                  abordar primeiro quem tem mais chance de fechar.
                </p>
              </div>
            </article>

            {/* Quadrante 3: CRM Kanban + CSV */}
            <article className="flex flex-col justify-between gap-6 border-app-border p-6 sm:p-8 md:border-r">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold tabular-nums">
                <span className="rounded-md bg-app-bg px-2.5 py-1 text-app-text">Novo · 4</span>
                <span className="text-slate-400" aria-hidden="true">
                  →
                </span>
                <span className="rounded-md bg-blue-50 px-2.5 py-1 text-blue-800">
                  Contatado · 3
                </span>
                <span className="text-slate-400" aria-hidden="true">
                  →
                </span>
                <span className="rounded-md bg-emerald-50 px-2.5 py-1 text-emerald-800">
                  Fechado · 2
                </span>
                <span className="ml-auto text-app-muted">Exportar CSV</span>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-bold text-app-text">CRM Kanban com exportação CSV</h3>
                <p className="text-base leading-relaxed text-app-muted">
                  Mova leads entre etapas, defina datas de follow-up, acompanhe o valor estimado do
                  funil e exporte sua lista em CSV quando quiser.
                </p>
              </div>
            </article>

            {/* Quadrante 4: Política anti-spam 100% manual */}
            <article className="flex flex-col justify-between gap-6 p-6 sm:p-8">
              <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-emerald-800">
                <span className="inline-flex h-2 w-2 rounded-full bg-emerald-600" aria-hidden="true" />
                <span>Contato 100% manual · Zero disparos automáticos ou robôs</span>
              </div>
              <div className="space-y-2">
                <h3 className="text-base font-bold text-app-text">
                  Política anti-spam para proteger seu número
                </h3>
                <p className="text-base leading-relaxed text-app-muted">
                  Nenhuma automação invasiva ou API não oficial de WhatsApp. Você revisa o perfil do
                  negócio e inicia cada conversa manualmente.
                </p>
              </div>
            </article>
          </div>
        </div>
      </section>

      {/* Planos — Grátis vs. Pro com foco claro no custo-benefício */}
      <section id="planos" className="scroll-mt-20 space-y-10">
        <div className="max-w-2xl space-y-2.5">
          <h2 className="text-2xl font-bold tracking-[-0.025em] text-app-text sm:text-3xl">
            Comece grátis e escale quando precisar de volume
          </h2>
          <p className="text-base leading-relaxed text-app-muted">
            Valide o fluxo com 5 créditos gratuitos e mude para 500 créditos mensais quando quiser
            prospectar toda semana.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Plano Grátis */}
          <article className="flex flex-col justify-between rounded-2xl border border-app-border bg-app-surface p-6 sm:p-8">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-app-text">Grátis</h3>
                <span className="text-sm font-medium text-app-muted">Sem cartão</span>
              </div>

              <p className="mt-4 text-4xl font-bold tracking-tight tabular-nums text-app-text">
                R$ 0
              </p>
              <p className="mt-1.5 text-sm text-app-muted">
                5 créditos de teste para conhecer a busca e o CRM.
              </p>

              <ul className="mt-7 space-y-3 border-t border-app-border pt-6 text-base text-app-text">
                {FREE_PLAN_ITEMS.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <CheckIcon />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-8">
              <Link
                to={isAuthenticated ? '/plano' : '/login'}
                className="inline-flex w-full items-center justify-center rounded-lg border border-app-border bg-app-surface px-4 py-3 text-sm font-semibold text-app-text transition-[background-color,border-color] duration-150 ease-out hover:border-slate-300 hover:bg-app-bg"
              >
                {isAuthenticated ? 'Ver meu plano' : 'Criar conta grátis'}
              </Link>
            </div>
          </article>

          {/* Plano Pro */}
          <article className="flex flex-col justify-between overflow-hidden rounded-2xl border-2 border-app-accent bg-app-surface shadow-[0_20px_40px_-24px_rgba(37,99,235,0.22)]">
            <div className="border-b border-blue-100 bg-[#EFF6FF]/75 px-6 py-6 sm:px-8 sm:py-7">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-lg font-bold text-app-text">Pro</h3>
                <span className="text-sm font-semibold text-app-accent">Mais escolhido</span>
              </div>

              <p className="mt-4 text-4xl font-bold tracking-tight tabular-nums text-app-text">
                R$ 49,90
                <span className="text-base font-normal text-app-muted">/mês</span>
              </p>
              <p className="mt-1.5 text-sm font-medium tabular-nums text-app-muted">
                500 créditos/mês · menos de R$ 0,10 por lead novo
              </p>
            </div>

            <div className="flex flex-1 flex-col justify-between p-6 sm:p-8">
              <ul className="space-y-3 text-base text-app-text">
                {PRO_PLAN_ITEMS.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <CheckIcon accent />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-8">
                <Link
                  to={isAuthenticated ? '/plano' : '/login'}
                  className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-app-accent px-4 py-3 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-app-accent-hover"
                >
                  <span>{isAuthenticated ? 'Ir para Meu Plano' : 'Criar conta grátis'}</span>
                  <ArrowRightIcon />
                </Link>
              </div>
            </div>
          </article>
        </div>
      </section>

      {/* FAQ editorial em 2 colunas com acordeão nativo e divisores 1px */}
      <section id="faq" className="scroll-mt-20">
        <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="space-y-2.5 lg:col-span-4">
            <h2 className="text-2xl font-bold tracking-[-0.025em] text-app-text sm:text-3xl">
              Dúvidas frequentes
            </h2>
            <p className="text-base leading-relaxed text-app-muted">
              Respostas diretas sobre créditos, abordagem manual e cancelamento.
            </p>
          </div>

          <div className="divide-y divide-app-border border-y border-app-border lg:col-span-8">
            {FAQ_ITEMS.map((item, index) => (
              <details key={item.question} open={index === 0} className="group py-5">
                <summary className="flex cursor-pointer items-center justify-between gap-4 text-base font-semibold text-app-text transition-colors duration-150 ease-out hover:text-app-accent">
                  <span>{item.question}</span>
                  <ChevronDownIcon />
                </summary>
                <p className="mt-3 max-w-[65ch] text-base leading-relaxed text-app-muted">
                  {item.answer}
                </p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Final coeso em Light Mode */}
      <section className="rounded-2xl border border-blue-200/80 bg-[#EFF6FF]/65 px-6 py-10 text-center sm:px-12 sm:py-14">
        <div className="mx-auto max-w-2xl space-y-4">
          <h2 className="text-2xl font-bold tracking-[-0.025em] text-app-text sm:text-3xl">
            Pronto para encontrar empresas locais que precisam de um site?
          </h2>
          <p className="text-base leading-relaxed text-app-muted">
            Entre com sua conta Google, receba 5 créditos grátis e prospecte com CRM integrado e
            abordagem 100% manual.
          </p>
          <div className="pt-2">
            <Link
              to={isAuthenticated ? '/buscar' : '/login'}
              className="inline-flex items-center gap-2 rounded-lg bg-app-accent px-6 py-3 text-sm font-semibold text-white transition-[background-color] duration-150 ease-out hover:bg-app-accent-hover"
            >
              <span>{isAuthenticated ? 'Abrir painel' : 'Começar grátis (5 créditos)'}</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
