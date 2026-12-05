import { Link, Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-app-bg text-app-text">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <footer className="border-t border-app-border bg-app-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-center text-xs text-app-muted md:flex-row md:text-left sm:px-6 lg:px-8">
          <div className="flex flex-col gap-1">
            <span className="font-medium text-app-text">
              SemSite — Prospecção de negócios locais sem site + CRM simplificado.
            </span>
            <span>100% manual no contato · Sem disparos automáticos de WhatsApp.</span>
          </div>

          <nav className="flex flex-wrap items-center justify-center gap-4" aria-label="Links legais">
            <Link
              to="/termos"
              className="font-medium text-app-muted transition-colors hover:text-app-text hover:underline underline-offset-4"
            >
              Termos de Uso
            </Link>
            <span className="text-app-border" aria-hidden="true">
              ·
            </span>
            <Link
              to="/privacidade"
              className="font-medium text-app-muted transition-colors hover:text-app-text hover:underline underline-offset-4"
            >
              Política de Privacidade
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
