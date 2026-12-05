import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <section className="mx-auto flex min-h-[60vh] max-w-xl items-center justify-center py-8">
      <div className="w-full rounded-2xl border border-app-border bg-app-surface p-8 text-center shadow-sm sm:p-10">
        <span className="inline-flex items-center rounded-full border border-app-border bg-app-bg px-3.5 py-1 text-xs font-semibold tracking-wider text-app-muted">
          ERRO 404
        </span>

        <p className="mt-4 text-5xl font-bold tracking-tight text-app-text sm:text-6xl">
          404
        </p>

        <h1 className="mt-3 text-2xl font-semibold tracking-tight text-app-text sm:text-3xl">
          Página não encontrada
        </h1>

        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-app-muted sm:text-base">
          O endereço que você tentou acessar não existe ou foi movido. Volte para a página
          inicial ou siga direto para a busca de leads.
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Link
            to="/"
            className="inline-flex w-full items-center justify-center rounded-lg bg-app-text px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 sm:w-auto"
          >
            Voltar ao início
          </Link>
          <Link
            to="/buscar"
            className="inline-flex w-full items-center justify-center rounded-lg border border-app-border bg-app-surface px-5 py-2.5 text-sm font-medium text-app-text transition-colors hover:bg-app-bg sm:w-auto"
          >
            Ir para buscar leads
          </Link>
        </div>
      </div>
    </section>
  );
}
