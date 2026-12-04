import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';

const navLinks = [
  { to: '/', label: 'Início', end: true },
  { to: '/buscar', label: 'Buscar' },
  { to: '/crm', label: 'CRM' },
  { to: '/plano', label: 'Plano' },
];

export function Navbar() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const linkClassName = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-app-bg text-app-text'
        : 'text-app-muted hover:bg-app-bg hover:text-app-text'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-app-border bg-app-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link
          to="/"
          className="flex items-center gap-2 text-base font-semibold tracking-tight text-app-text"
          onClick={() => setMobileMenuOpen(false)}
        >
          <span className="flex h-7 w-7 items-center justify-center rounded-md bg-app-text text-xs font-bold text-white">
            S
          </span>
          <span>SemSite</span>
        </Link>

        <nav className="hidden items-center gap-1 md:flex" aria-label="Navegação principal">
          {navLinks.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.end} className={linkClassName}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden items-center gap-3 md:flex">
          <Link
            to="/login"
            className="rounded-lg border border-app-border bg-app-surface px-4 py-2 text-sm font-medium text-app-text transition-colors hover:bg-app-bg"
          >
            Entrar
          </Link>
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-app-border bg-app-surface p-2 text-app-text hover:bg-app-bg md:hidden"
          aria-label="Abrir menu de navegação"
          aria-expanded={mobileMenuOpen}
          onClick={() => setMobileMenuOpen((prev) => !prev)}
        >
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            {mobileMenuOpen ? (
              <>
                <path d="M18 6 6 18" />
                <path d="m6 6 12 12" />
              </>
            ) : (
              <>
                <path d="M4 6h16" />
                <path d="M4 12h16" />
                <path d="M4 18h16" />
              </>
            )}
          </svg>
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="border-t border-app-border bg-app-surface px-4 py-3 md:hidden">
          <nav className="flex flex-col gap-1" aria-label="Navegação móvel">
            {navLinks.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={linkClassName}
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </NavLink>
            ))}
            <Link
              to="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="mt-2 rounded-lg border border-app-border bg-app-bg px-3 py-2 text-center text-sm font-medium text-app-text"
            >
              Entrar
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
