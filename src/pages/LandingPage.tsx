import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface StepItem {
  number: string;
  title: string;
  description: string;
}

interface DifferentialItem {
  id: 'social' | 'score' | 'crm' | 'manual';
  title: string;
  description: string;
}

interface FaqItem {
  question: string;
  answer: string;
}

const HOW_IT_WORKS_STEPS: readonly StepItem[] = [
  {
    number: '01',
    title: 'Busque por nicho e cidade',
    description:
      'Escolha o segmento (clínica odontológica, barbearia, pizzaria, oficina e outros), a cidade e o estado no Brasil para localizar empresas sem site próprio.',
  },
  {
    number: '02',
    title: 'Veja o Score de Oportunidade e salve automaticamente no CRM',
    description:
      'Cada lead novo já chega avaliado de 0 a 100 com motivos objetivos de prioridade e é salvo automaticamente no seu funil, sem cobrança por duplicados.',
  },
  {
    number: '03',
    title: 'Organize o funil e faça a abordagem 100% manual no WhatsApp',
    description:
      'Acompanhe o estágio de cada negociação, agende follow-ups e abra o WhatsApp para iniciar sua conversa de forma 100% manual, sem robôs ou spam.',
  },
];

const DIFFERENTIALS: readonly DifferentialItem[] = [
  {
    id: 'social',
    title: 'Detecção de redes sociais e Linktree como sem site próprio',
    description:
      'Identifica negócios que usam apenas Instagram, Facebook, Linktree ou cardápios de terceiros como empresas sem site próprio — revelando oportunidades reais.',
  },
  {
    id: 'score',
    title: 'Score de Oportunidade (0–100)',
    description:
      'Pontuação automática com motivos claros (presença digital, nota média, volume de avaliações e telefone) para você priorizar os leads com maior chance de fechar.',
  },
  {
    id: 'crm',
    title: 'CRM Kanban + exportação CSV',
    description:
      'Funil visual para mover oportunidades por etapa, controlar datas de follow-up, valor estimado e histórico de interações — com exportação CSV quando precisar.',
  },
  {
    id: 'manual',
    title: 'Política anti-spam (100% manual)',
    description:
      'Zero disparos automáticos de WhatsApp, sem robôs ou APIs não oficiais. Você controla cada mensagem manualmente para proteger seu número e construir confiança.',
  },
];

const FREE_PLAN_ITEMS = [
  '5 créditos de teste ao criar a conta',
  'Busca local com detecção de Instagram e Linktree',
  'Score de Oportunidade (0–100) com motivos claros',
  'CRM Kanban simplificado + exportação CSV',
  'Abordagem 100% manual (zero disparos automáticos)',
] as const;

const PRO_PLAN_ITEMS = [
  '500 créditos/mês com renovação mensal automática',
  'Deduplicação automática (zero cobrança por lead repetido)',
  'Busca paginada com detecção de redes sociais e Linktree',
  'CRM Kanban completo com follow-up, valor estimado e CSV',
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
      'Não. Todo contato é 100% manual — o SemSite nunca realiza disparos automáticos, envio em massa, automação ou spam no WhatsApp.',
  },
  {
    question: 'Cobram por lead repetido que já tenho no CRM?',
    answer:
      'Não. Nossa deduplicação automática identifica negócios que já estão salvos no seu CRM e impede qualquer cobrança duplicada de créditos.',
  },
  {
    question: 'Como funciona o cancelamento do plano Pro?',
    answer:
      'Você pode cancelar quando quiser diretamente pela Cakto, sem multa ou fidelidade, e sem perder nenhum dos leads, anotações ou histórico já salvos no seu CRM.',
  },
];

function CheckIcon() {
  return (
    <svg
      className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600"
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

function DifferentialIcon({ id }: { id: DifferentialItem['id'] }) {
  switch (id) {
    case 'social':
      return (
        <svg
          className="h-5 w-5 text-app-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M3.6 9h16.8" />
          <path d="M3.6 15h16.8" />
          <path d="M11.5 3a17 17 0 0 0 0 18" />
          <path d="M12.5 3a17 17 0 0 1 0 18" />
        </svg>
      );
    case 'score':
      return (
        <svg
          className="h-5 w-5 text-app-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M3 3v18h18" />
          <path d="m7 14 4-4 3 3 5-6" />
        </svg>
      );
    case 'crm':
      return (
        <svg
          className="h-5 w-5 text-app-accent"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="3" y="4" width="5" height="16" rx="1.5" />
          <rect x="10" y="4" width="5" height="11" rx="1.5" />
          <rect x="17" y="4" width="4" height="14" rx="1.5" />
        </svg>
      );
    case 'manual':
      return (
        <svg
          className="h-5 w-5 text-emerald-700"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3 4 7v6c0 5 3.4 7.7 8 9 4.6-1.3 8-4 8-9V7l-8-4Z" />
          <path d="m9 12 2 2 4-4" />
        </svg>
      );
  }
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
    <div className="space-y-16 py-2 sm:space-y-20">
      {/* Discrete Quick-Access Bar for Authenticated Users */}
      {isAuthenticated && (
        <section
          aria-label="Acesso rápido ao painel"
          className="flex flex-col justify-between gap-3 rounded-xl border border-app-border bg-app-surface px-5 py-3.5 shadow-xs sm:flex-row sm:items-center"
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
            <span className="font-medium text-app-text">
              Sessão ativa{firstName ? `, ${firstName}` : ''}. Continue sua prospecção no painel.
            </span>
            {credits !== null && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                <span aria-hidden="true">⚡</span>
                <span>{credits === 1 ? '1 crédito' : `${credits} créditos`}</span>
              </span>
            )}
          </div>

          <Link
            to="/buscar"
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-app-text px-4 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span>Abrir painel</span>
            <ArrowRightIcon />
          </Link>
        </section>
      )}

      {/* Hero */}
      <section className="rounded-2xl border border-app-border bg-app-surface p-6 shadow-xs sm:p-10 lg:p-12">
        <div className="grid gap-10 lg:grid-cols-12 lg:items-center">
          <div className="space-y-6 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-3 py-1 text-xs font-semibold text-app-muted">
                Para freelancers e agências de sites no Brasil
              </span>
              <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                Abordagem 100% manual · Zero spam
              </span>
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-app-text sm:text-4xl lg:text-[2.6rem] lg:leading-[1.15]">
              Encontre negócios locais sem site próprio — inclusive quem usa apenas Instagram ou
              Linktree.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-app-muted sm:text-lg">
              Combine busca local por nicho e cidade, Score de Oportunidade de 0 a 100 e um CRM
              simplificado para priorizar os melhores leads e fechar projetos de sites com contato
              100% manual.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to={isAuthenticated ? '/buscar' : '/login'}
                className="inline-flex items-center gap-2 rounded-lg bg-app-accent px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-app-accent-hover"
              >
                <span>{isAuthenticated ? 'Abrir painel' : 'Começar grátis (5 créditos)'}</span>
                <ArrowRightIcon />
              </Link>

              <a
                href="#como-funciona"
                className="inline-flex items-center justify-center rounded-lg border border-app-border bg-app-surface px-5 py-3 text-sm font-semibold text-app-text transition-colors hover:bg-app-bg"
              >
                Ver como funciona
              </a>
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-app-border pt-4 text-xs text-app-muted">
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon />
                <span>5 créditos grátis no cadastro</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon />
                <span>Deduplicação automática no CRM</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CheckIcon />
                <span>Zero disparos automáticos de WhatsApp</span>
              </span>
            </div>
          </div>

          {/* Visual Example Card */}
          <div className="lg:col-span-5">
            <div className="rounded-xl border border-app-border bg-app-bg p-5">
              <div className="flex items-center justify-between gap-2 border-b border-app-border pb-3">
                <span className="text-xs font-semibold uppercase tracking-wide text-app-muted">
                  Exemplo de oportunidade
                </span>
                <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-800">
                  Score 92/100
                </span>
              </div>

              <div className="mt-4 space-y-4">
                <div className="rounded-lg border border-app-border bg-app-surface p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-app-text">Clínica Sorriso Centro</p>
                      <p className="mt-0.5 text-xs text-app-muted">
                        Clínica odontológica · Campinas, SP
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                      Sem site próprio
                    </span>
                  </div>

                  <p className="mt-2.5 inline-flex items-center rounded-md border border-blue-200 bg-blue-50 px-2.5 py-1 text-xs font-medium text-blue-900">
                    Link detectado: apenas Instagram (sem domínio próprio)
                  </p>

                  <ul className="mt-3 space-y-1.5 text-xs text-app-muted">
                    <li className="flex items-start gap-2">
                      <CheckIcon />
                      <span>Boa reputação local: 4,8 ★ (142 avaliações)</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckIcon />
                      <span>Telefone comercial disponível para contato</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckIcon />
                      <span>Salvo automaticamente na coluna Novo do CRM</span>
                    </li>
                  </ul>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-app-border bg-app-surface px-4 py-3 text-xs">
                  <span className="font-medium text-app-muted">Próxima ação no CRM</span>
                  <span className="rounded-md border border-emerald-200 bg-emerald-50 px-2.5 py-1 font-semibold text-emerald-800">
                    Contato manual no WhatsApp
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Como funciona (3 passos numerados) */}
      <section id="como-funciona" className="scroll-mt-20 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-app-accent">
            Como funciona
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-app-text sm:text-3xl">
            Do filtro local ao cliente fechado em 3 passos diretos
          </h2>
          <p className="text-sm leading-relaxed text-app-muted sm:text-base">
            Um fluxo pensado para quem vende sites para negócios locais e quer prospecção organizada
            sem planilhas soltas e sem automação invasiva.
          </p>
        </div>

        <ol className="grid gap-5 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <li
              key={step.number}
              className="flex flex-col rounded-xl border border-app-border bg-app-surface p-6 shadow-xs"
            >
              <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-app-border bg-app-bg text-sm font-bold text-app-text">
                {step.number}
              </span>
              <h3 className="mt-4 text-base font-bold text-app-text">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-app-muted">{step.description}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Diferenciais (4 cartões limpos) */}
      <section className="space-y-8" aria-labelledby="diferenciais-heading">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-app-accent">
            Diferenciais
          </p>
          <h2
            id="diferenciais-heading"
            className="text-2xl font-bold tracking-tight text-app-text sm:text-3xl"
          >
            Prospecção qualificada com foco em conversão e ética
          </h2>
          <p className="text-sm leading-relaxed text-app-muted sm:text-base">
            Recursos essenciais para encontrar bons compradores, gerenciar seu pipeline comercial e
            manter cada abordagem 100% manual.
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          {DIFFERENTIALS.map((item) => (
            <article
              key={item.id}
              className="rounded-xl border border-app-border bg-app-surface p-6 shadow-xs"
            >
              <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-app-border bg-app-bg">
                <DifferentialIcon id={item.id} />
              </div>
              <h3 className="mt-4 text-base font-bold text-app-text">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-app-muted">{item.description}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Planos (Grátis vs. Pro R$ 49,90/mês) */}
      <section id="planos" className="scroll-mt-20 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-app-accent">Planos</p>
          <h2 className="text-2xl font-bold tracking-tight text-app-text sm:text-3xl">
            Comece grátis e faça upgrade quando precisar de volume
          </h2>
          <p className="text-sm leading-relaxed text-app-muted sm:text-base">
            Teste a prospecção com 5 créditos gratuitos e escale para 500 créditos mensais no Plano
            Pro por R$ 49,90/mês.
          </p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Plano Grátis */}
          <article className="flex flex-col justify-between rounded-xl border border-app-border bg-app-surface p-6 shadow-xs sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-app-text">Grátis</h3>
                <span className="rounded-full border border-app-border bg-app-bg px-2.5 py-0.5 text-xs font-semibold text-app-muted">
                  5 créditos de teste
                </span>
              </div>

              <p className="mt-3 text-3xl font-bold tracking-tight text-app-text">
                R$ 0
                <span className="ml-1.5 text-sm font-normal text-app-muted">para testar</span>
              </p>
              <p className="mt-1.5 text-sm text-app-muted">
                Ideal para validar sua prospecção local e testar o CRM simplificado sem cartão.
              </p>

              <ul className="mt-6 space-y-2.5 text-sm text-app-text">
                {FREE_PLAN_ITEMS.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <CheckIcon />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 border-t border-app-border pt-5">
              <Link
                to={isAuthenticated ? '/plano' : '/login'}
                className="inline-flex w-full items-center justify-center rounded-lg border border-app-border bg-app-surface px-4 py-2.5 text-sm font-semibold text-app-text transition-colors hover:bg-app-bg"
              >
                {isAuthenticated ? 'Ver meu plano' : 'Criar conta grátis'}
              </Link>
            </div>
          </article>

          {/* Plano Pro */}
          <article className="flex flex-col justify-between rounded-xl border-2 border-app-accent bg-app-surface p-6 shadow-xs sm:p-7">
            <div>
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-lg font-bold text-app-text">Pro</h3>
                <span className="rounded-full bg-app-accent px-2.5 py-0.5 text-xs font-semibold text-white">
                  500 créditos/mês
                </span>
              </div>

              <p className="mt-3 text-3xl font-bold tracking-tight text-app-text">
                R$ 49,90
                <span className="text-sm font-normal text-app-muted">/mês</span>
              </p>
              <p className="mt-1.5 text-sm text-app-muted">
                Para freelancers e agências que prospectam negócios locais toda semana.
              </p>

              <ul className="mt-6 space-y-2.5 text-sm text-app-text">
                {PRO_PLAN_ITEMS.map((feature) => (
                  <li key={feature} className="flex items-start gap-2.5">
                    <CheckIcon />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="mt-7 border-t border-app-border pt-5">
              <Link
                to={isAuthenticated ? '/plano' : '/login'}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-app-accent px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-app-accent-hover"
              >
                <span>{isAuthenticated ? 'Ir para Meu Plano' : 'Criar conta grátis'}</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </article>
        </div>
      </section>

      {/* FAQ curto (exatamente 4 perguntas) */}
      <section id="faq" className="scroll-mt-20 space-y-8">
        <div className="max-w-2xl space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wider text-app-accent">
            Perguntas frequentes
          </p>
          <h2 className="text-2xl font-bold tracking-tight text-app-text sm:text-3xl">
            Dúvidas rápidas sobre o SemSite
          </h2>
          <p className="text-sm leading-relaxed text-app-muted sm:text-base">
            Transparência total sobre créditos, política anti-spam e assinatura.
          </p>
        </div>

        <dl className="grid gap-5 md:grid-cols-2">
          {FAQ_ITEMS.map((item) => (
            <div
              key={item.question}
              className="rounded-xl border border-app-border bg-app-surface p-6 shadow-xs"
            >
              <dt className="text-base font-bold text-app-text">{item.question}</dt>
              <dd className="mt-2 text-sm leading-relaxed text-app-muted">{item.answer}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* CTA Final */}
      <section className="rounded-2xl border border-app-border bg-app-surface p-6 shadow-xs sm:p-8">
        <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
          <div className="max-w-xl space-y-1.5">
            <h2 className="text-xl font-bold tracking-tight text-app-text sm:text-2xl">
              Pronto para encontrar empresas locais que precisam de um site?
            </h2>
            <p className="text-sm leading-relaxed text-app-muted">
              Entre com sua conta Google, receba 5 créditos grátis e faça sua prospecção com CRM
              integrado e abordagem 100% manual.
            </p>
          </div>

          <Link
            to={isAuthenticated ? '/buscar' : '/login'}
            className="inline-flex w-fit shrink-0 items-center gap-2 rounded-lg bg-app-text px-5 py-3 text-sm font-semibold text-white transition-opacity hover:opacity-90"
          >
            <span>{isAuthenticated ? 'Abrir painel' : 'Começar grátis (5 créditos)'}</span>
            <ArrowRightIcon />
          </Link>
        </div>
      </section>
    </div>
  );
}
