import { Outlet } from 'react-router-dom';
import { Navbar } from './Navbar';

export function Layout() {
  return (
    <div className="flex min-h-screen flex-col bg-app-bg text-app-text">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6 lg:px-8">
        <Outlet />
      </main>
      <footer className="border-t border-app-border bg-app-surface">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-app-muted sm:flex-row sm:px-6 lg:px-8">
          <span>SemSite — Prospecção de negócios locais sem site + CRM simplificado.</span>
          <span>100% manual no contato · Sem disparos automáticos de WhatsApp.</span>
        </div>
      </footer>
    </div>
  );
}
