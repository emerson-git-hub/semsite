import { Link } from 'react-router-dom';

export function TermsPage() {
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
          to="/privacidade"
          className="text-sm font-medium text-app-accent transition-colors hover:text-app-accent-hover hover:underline underline-offset-4"
        >
          Ver Política de Privacidade
        </Link>
      </div>

      <article className="rounded-2xl border border-app-border bg-app-surface p-6 shadow-xs sm:p-10">
        <header className="border-b border-app-border pb-6">
          <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-3 py-1 text-xs font-medium text-app-muted">
            Documento legal
          </span>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-app-text sm:text-3xl">
            Termos de Uso
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-app-muted">
            Estes Termos de Uso regulam o acesso e a utilização da plataforma{' '}
            <strong className="font-semibold text-app-text">SemSite</strong>. Ao criar uma conta ou
            utilizar nossos serviços, você concorda com as regras abaixo.
          </p>
        </header>

        <div className="mt-8 space-y-8 text-sm leading-relaxed text-app-muted">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              1. Objeto do SemSite e uso de dados públicos
            </h2>
            <p>
              O <strong className="font-semibold text-app-text">SemSite</strong> é um software web
              (Micro SaaS) desenvolvido para criadores de sites, freelancers e agências no Brasil
              encontrarem negócios locais sem site próprio e organizarem seu funil comercial em um
              CRM simplificado.
            </p>
            <p>
              As buscas realizadas na plataforma consultam exclusivamente{' '}
              <strong className="font-semibold text-app-text">
                informações comerciais disponíveis publicamente
              </strong>{' '}
              de estabelecimentos (como nome comercial, categoria, endereço, telefone comercial e
              indicação de presença digital) para fins de prospecção B2B lícita.
            </p>
            <p>
              Cabe exclusivamente ao usuário validar a adequação dos dados antes do contato e
              conduzir sua prospecção em conformidade com a legislação brasileira aplicável,
              incluindo a LGPD (Lei nº 13.709/2018).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              2. Contato 100% manual e proibição de automação ou spam no WhatsApp
            </h2>
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-900">
              <p className="font-semibold">Regra fixa anti-spam:</p>
              <p className="mt-1 text-xs leading-relaxed sm:text-sm">
                O SemSite <strong>não</strong> realiza disparos automáticos, envios em massa,
                operação por robôs nem integração com APIs não oficiais de WhatsApp. Toda abordagem
                comercial é <strong>100% manual</strong> e de inteira responsabilidade do usuário.
              </p>
            </div>
            <p>
              É estritamente proibido utilizar dados obtidos no SemSite para prática de spam,
              assédio comercial, fraudes, envio automatizado de mensagens ou qualquer atividade que
              viole os termos de uso de plataformas de mensageria de terceiros.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              3. Funcionamento dos créditos e deduplicação
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-semibold text-app-text">Plano Grátis:</strong> novos
                usuários recebem <strong className="font-semibold text-app-text">5 créditos iniciais</strong>{' '}
                para testar a busca de estabelecimentos e o CRM sem custo.
              </li>
              <li>
                <strong className="font-semibold text-app-text">Consumo por lead novo único:</strong>{' '}
                cada lead novo único retornado e entregue ao usuário consome{' '}
                <strong className="font-semibold text-app-text">1 crédito</strong>, com controle e
                validação executados no servidor.
              </li>
              <li>
                <strong className="font-semibold text-app-text">Sem cobrança por repetição:</strong>{' '}
                estabelecimentos repetidos que já estejam presentes no CRM da conta não geram nova
                cobrança de créditos.
              </li>
              <li>
                Os créditos são vinculados exclusivamente à conta cadastrada, não sendo
                transferíveis entre usuários nem conversíveis em dinheiro.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              4. Assinatura mensal Pro, pagamentos e cancelamento
            </h2>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                <strong className="font-semibold text-app-text">Plano Pro (R$ 49,90/mês):</strong>{' '}
                oferece <strong className="font-semibold text-app-text">500 créditos mensais</strong>{' '}
                para prospecção contínua, com cobrança recorrente mensal.
              </li>
              <li>
                <strong className="font-semibold text-app-text">Processamento via Cakto:</strong> o
                checkout, a renovação mensal e a gestão financeira da assinatura são processados
                pela plataforma <strong className="font-semibold text-app-text">Cakto</strong>. A
                liberação e a atualização do plano ocorrem mediante confirmação eletrônica recebida
                pelo SemSite.
              </li>
              <li>
                <strong className="font-semibold text-app-text">Cancelamento sem perda de dados:</strong>{' '}
                o usuário pode cancelar a renovação do plano Pro a qualquer momento, sem multa
                contratual. O cancelamento interrompe futuras cobranças e{' '}
                <strong className="font-semibold text-app-text">
                  não exclui os leads já salvos no CRM
                </strong>{' '}
                da sua conta.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              5. Limitações de uso e suspensão por abuso
            </h2>
            <p>
              Para garantir a estabilidade, a segurança e o uso justo do SemSite por todos os
              clientes, não é permitido:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              <li>
                Criar múltiplas contas artificiais com o objetivo de acumular créditos gratuitos de
                forma indevida.
              </li>
              <li>
                Tentar burlar limites de cota no servidor, contornar a verificação anti-bot
                (Cloudflare Turnstile) ou executar scripts automatizados contra a interface ou APIs
                do SemSite.
              </li>
              <li>
                Revender acesso à plataforma, compartilhar credenciais de forma abusiva ou utilizar
                o serviço para finalidades ilícitas.
              </li>
            </ul>
            <p>
              Em caso de violação destes Termos ou suspeita fundamentada de abuso técnico ou
              comercial, o SemSite poderá restringir recursos, suspender temporariamente ou encerrar
              a conta infratora.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold tracking-tight text-app-text">
              6. Disponibilidade, alterações e privacidade
            </h2>
            <p>
              O SemSite envida esforços contínuos para manter o serviço disponível e preciso, mas
              depende de provedores de infraestrutura e fontes públicas de dados comerciais que
              podem sofrer oscilações ou desatualizações pontuais.
            </p>
            <p>
              Estes Termos podem ser atualizados periodicamente para refletir evoluções técnicas ou
              legais. O tratamento de dados pessoais da sua conta é detalhado na nossa{' '}
              <Link
                to="/privacidade"
                className="font-medium text-app-accent underline underline-offset-2 transition-colors hover:text-app-accent-hover"
              >
                Política de Privacidade
              </Link>
              .
            </p>
          </section>
        </div>

        <footer className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-app-border pt-6 text-xs text-app-muted sm:flex-row sm:items-center">
          <span>Dúvidas sobre estes Termos? Escreva para privacidade@semsite.com.br</span>
          <div className="flex items-center gap-4">
            <Link
              to="/privacidade"
              className="font-medium text-app-text transition-colors hover:text-app-accent hover:underline underline-offset-4"
            >
              Política de Privacidade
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
