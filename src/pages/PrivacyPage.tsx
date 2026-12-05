import { Link } from 'react-router-dom';

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-app-muted transition-colors hover:text-app-text"
        >
          <span aria-hidden="true">←</span>
          <span>Voltar ao início</span>
        </Link>

        <Link
          to="/termos"
          className="text-sm font-medium text-app-accent transition-colors hover:text-app-accent-hover hover:underline underline-offset-4"
        >
          Ver Termos de Uso
        </Link>
      </div>

      <article className="rounded-2xl border border-app-border bg-app-surface p-6 shadow-xs sm:p-10">
        <header className="border-b border-app-border pb-6">
          <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-3 py-1 text-xs font-medium text-app-muted">
            LGPD · Lei nº 13.709/2018
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-app-text sm:text-3xl">
            Política de Privacidade
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-app-muted">
            Esta Política de Privacidade explica como o{' '}
            <strong className="font-semibold text-app-text">SemSite</strong> coleta, utiliza,
            armazena e protege seus dados pessoais em conformidade com a Lei Geral de Proteção de
            Dados Pessoais (<strong className="font-semibold text-app-text">Lei nº 13.709/2018 — LGPD</strong>).
          </p>
        </header>

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-app-muted">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              1. Dados coletados e autenticação
            </h2>
            <p>
              Coletamos apenas o mínimo necessário para operar sua conta com segurança e oferecer os
              recursos de prospecção e CRM:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-semibold text-app-text">Login com Google (OAuth):</strong>{' '}
                ao entrar na plataforma via conta Google (Supabase Auth), recebemos apenas seu{' '}
                <strong className="font-semibold text-app-text">nome</strong>,{' '}
                <strong className="font-semibold text-app-text">endereço de e-mail</strong> e{' '}
                <strong className="font-semibold text-app-text">foto de perfil</strong> para
                identificar e personalizar sua conta.
              </li>
              <li>
                <strong className="font-semibold text-app-text">
                  Verificação anti-bot (Cloudflare Turnstile):
                </strong>{' '}
                utilizamos o Cloudflare Turnstile em fluxos sensíveis (como acesso à conta e buscas)
                para proteger a plataforma contra acessos automatizados e abuso. O serviço analisa
                sinais técnicos estritamente necessários para confirmar interações legítimas.
              </li>
              <li>
                <strong className="font-semibold text-app-text">Dados operacionais do uso:</strong>{' '}
                registramos seu plano ativo, saldo de créditos, histórico de buscas e os leads,
                notas e etapas do funil comercial que você salvar no seu CRM.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              2. Armazenamento seguro, infraestrutura serverless e RLS
            </h2>
            <p>
              A arquitetura do SemSite é 100% serverless e adota medidas técnicas para proteger a
              confidencialidade e o isolamento dos seus dados:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-semibold text-app-text">
                  Supabase PostgreSQL com Row Level Security (RLS):
                </strong>{' '}
                todos os dados de perfil, buscas, leads e funil do CRM são armazenados em banco de
                dados PostgreSQL no Supabase com políticas de{' '}
                <strong className="font-semibold text-app-text">Row Level Security (RLS)</strong>{' '}
                habilitadas, garantindo isolamento rigoroso para que cada usuário acesse somente os
                seus próprios registros.
              </li>
              <li>
                <strong className="font-semibold text-app-text">
                  Hospedagem serverless na Cloudflare:
                </strong>{' '}
                a interface web e as funções de API são executadas na infraestrutura serverless da
                Cloudflare (Cloudflare Pages e Pages Functions), com comunicação protegida por
                criptografia HTTPS/TLS.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              3. Pagamentos processados pela Cakto
            </h2>
            <p>
              As assinaturas do plano Pro (R$ 49,90/mês) são processadas integralmente pela{' '}
              <strong className="font-semibold text-app-text">Cakto</strong>. O SemSite{' '}
              <strong className="font-semibold text-app-text">
                não coleta nem armazena dados de cartão de crédito
              </strong>{' '}
              ou dados bancários sensíveis.
            </p>
            <p>
              Recebemos da Cakto apenas notificações seguras via webhook contendo o status da
              assinatura (como ativação, renovação mensal, cancelamento ou inadimplência) vinculadas
              ao e-mail da conta, com a finalidade exclusiva de liberar ou ajustar seu plano e seus
              créditos.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              4. Uso das informações e ausência de venda de dados
            </h2>
            <p>
              Seus dados pessoais são utilizados exclusivamente para autenticar seu acesso, manter
              seu CRM funcionando, controlar sua cota de créditos, processar atualizações da sua
              assinatura e prevenir fraudes ou abusos.
            </p>
            <p>
              O SemSite não comercializa, aluga nem compartilha seus dados pessoais ou sua lista de
              leads do CRM com terceiros para fins publicitários. O compartilhamento ocorre apenas
              com os operadores essenciais da infraestrutura citada acima (Google OAuth, Supabase,
              Cloudflare e Cakto) ou mediante obrigação legal.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              5. Seus direitos como titular de dados (LGPD)
            </h2>
            <p>
              Nos termos do art. 18 da Lei nº 13.709/2018 (LGPD), você pode exercer a qualquer
              momento os seguintes direitos em relação aos seus dados pessoais:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-semibold text-app-text">Confirmação e acesso:</strong>{' '}
                confirmar a existência do tratamento e solicitar acesso aos dados mantidos sobre a
                sua conta.
              </li>
              <li>
                <strong className="font-semibold text-app-text">Correção:</strong> solicitar a
                retificação de dados incompletos, inexatos ou desatualizados.
              </li>
              <li>
                <strong className="font-semibold text-app-text">
                  Portabilidade e exportação CSV:
                </strong>{' '}
                exportar seus leads salvos no CRM em formato CSV diretamente na plataforma ou
                solicitar informações sobre a portabilidade dos seus dados.
              </li>
              <li>
                <strong className="font-semibold text-app-text">Eliminação de dados:</strong>{' '}
                solicitar o encerramento da sua conta e a exclusão definitiva dos dados pessoais
                armazenados, ressalvadas hipóteses legais de guarda obrigatória.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              6. Canal de contato para privacidade e exclusão de conta
            </h2>
            <div className="rounded-xl border border-app-border bg-app-bg p-4">
              <p className="text-sm text-app-text">
                Para exercer seus direitos previstos na LGPD, tirar dúvidas sobre privacidade ou
                solicitar a{' '}
                <strong className="font-semibold">exclusão da sua conta e dos seus dados</strong>,
                entre em contato pelo e-mail:
              </p>
              <p className="mt-2">
                <a
                  href="mailto:privacidade@semsite.com.br"
                  className="text-sm font-semibold text-app-accent underline underline-offset-2 transition-colors hover:text-app-accent-hover"
                >
                  privacidade@semsite.com.br
                </a>
              </p>
              <p className="mt-2 text-xs text-app-muted">
                Para agilizar o atendimento, envie a solicitação a partir do mesmo e-mail utilizado
                no Login com Google da sua conta no SemSite.
              </p>
            </div>
          </section>
        </div>

        <footer className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-app-border pt-6 text-xs text-app-muted sm:flex-row sm:items-center">
          <span>Consulte também as regras de utilização da plataforma.</span>
          <div className="flex items-center gap-4">
            <Link
              to="/termos"
              className="font-medium text-app-text transition-colors hover:text-app-accent hover:underline underline-offset-4"
            >
              Termos de Uso
            </Link>
            <Link
              to="/"
              className="font-medium text-app-text transition-colors hover:text-app-accent hover:underline underline-offset-4"
            >
              Página inicial
            </Link>
          </div>
        </footer>
      </article>
    </div>
  );
}
