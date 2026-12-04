export function BuscarPage() {
  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight text-app-text">Buscar negócios sem site</h1>
        <p className="text-sm text-app-muted">
          Pesquise empresas locais por nicho e cidade para identificar oportunidades de criação de
          sites.
        </p>
      </div>

      <section className="rounded-xl border border-app-border bg-app-surface p-6">
        <form
          onSubmit={(event) => event.preventDefault()}
          className="grid gap-4 sm:grid-cols-3"
        >
          <div>
            <label htmlFor="nicho" className="block text-xs font-medium text-app-muted">
              Nicho / Categoria
            </label>
            <input
              id="nicho"
              type="text"
              placeholder="Ex.: Clínica odontológica"
              className="mt-1.5 w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-sm text-app-text placeholder:text-app-muted/70 focus:border-app-text focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="cidade" className="block text-xs font-medium text-app-muted">
              Cidade / UF
            </label>
            <input
              id="cidade"
              type="text"
              placeholder="Ex.: Curitiba - PR"
              className="mt-1.5 w-full rounded-lg border border-app-border bg-app-bg px-3 py-2 text-sm text-app-text placeholder:text-app-muted/70 focus:border-app-text focus:outline-none"
            />
          </div>

          <div className="flex items-end">
            <button
              type="submit"
              disabled
              className="w-full cursor-not-allowed rounded-lg border border-app-border bg-app-bg px-4 py-2 text-sm font-medium text-app-muted"
            >
              Buscar leads (em breve)
            </button>
          </div>
        </form>
      </section>

      <section className="rounded-xl border border-dashed border-app-border bg-app-surface p-10 text-center">
        <p className="text-sm font-medium text-app-text">Nenhuma busca realizada ainda</p>
        <p className="mt-1 text-xs text-app-muted">
          A integração com a API Serper.dev via Cloudflare Pages Functions exibirá aqui os
          estabelecimentos sem website.
        </p>
      </section>
    </div>
  );
}
