import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

interface NavItem {
  to: string;
  label: string;
  end?: boolean;
}

const guestNavLinks: NavItem[] = [
  { to: '/', label: 'Início', end: true },
  { to: '/plano', label: 'Plano' },
];

const authenticatedNavLinks: NavItem[] = [
  { to: '/buscar', label: 'Buscar' },
  { to: '/crm', label: 'CRM' },
  { to: '/plano', label: 'Meu Plano' },
];

function getInitials(name: string): string {
  const cleaned = name.trim();
  if (!cleaned) {
    return 'U';
  }

  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  return cleaned.slice(0, 2).toUpperCase();
}

function formatCreditsLabel(credits: number | null, loading: boolean): string {
  if (loading || credits === null) {
    return '...';
  }

  return credits === 1 ? '1 crédito' : `${credits} créditos`;
}

export function Navbar() {
  const { user, profile, credits, loading, signOut } = useAuth();
  const navigate = useNavigate();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const isAuthenticated = Boolean(user);
  const navLinks = isAuthenticated ? authenticatedNavLinks : guestNavLinks;

  const metadataName =
    typeof user?.user_metadata?.full_name === 'string'
      ? user.user_metadata.full_name.trim()
      : typeof user?.user_metadata?.name === 'string'
        ? user.user_metadata.name.trim()
        : '';

  const metadataAvatar =
    typeof user?.user_metadata?.avatar_url === 'string'
      ? user.user_metadata.avatar_url
      : typeof user?.user_metadata?.picture === 'string'
        ? user.user_metadata.picture
        : null;

  const userEmail = profile?.email ?? user?.email ?? '';
  const displayName =
    profile?.full_name?.trim() ||
    metadataName ||
    (userEmail ? userEmail.split('@')[0] : 'Usuário');
  const avatarUrl = profile?.avatar_url || metadataAvatar;
  const showAvatarImage = Boolean(avatarUrl && failedAvatarUrl !== avatarUrl);
  const initials = getInitials(displayName);
  const creditsLabel = formatCreditsLabel(credits, loading);

  const linkClassName = ({ isActive }: { isActive: boolean }) =>
    `rounded-md px-3 py-2 text-sm font-medium transition-colors ${
      isActive
        ? 'bg-app-bg text-app-text'
        : 'text-app-muted hover:bg-app-bg hover:text-app-text'
    }`;

  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }

    setSigningOut(true);
    try {
      await signOut();
    } finally {
      setSigningOut(false);
      setMobileMenuOpen(false);
      navigate('/login', { replace: true });
    }
  };

  return (
    <header className="sticky top-0 z-30 border-b border-app-border bg-app-surface">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <Link
          to={isAuthenticated ? '/buscar' : '/'}
          className="flex shrink-0 items-center gap-2 text-base font-semibold tracking-tight text-app-text"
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
          {loading && !isAuthenticated ? (
            <div
              className="h-9 w-24 animate-pulse rounded-lg border border-app-border bg-app-bg"
              aria-hidden="true"
            />
          ) : isAuthenticated ? (
            <>
              <Link
                to="/plano"
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-900 transition-colors hover:bg-amber-100"
                title="Saldo de créditos disponíveis"
              >
                <span aria-hidden="true">⚡</span>
                <span>{creditsLabel}</span>
              </Link>

              <div className="flex items-center gap-2.5 border-l border-app-border pl-3">
                {showAvatarImage && avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedAvatarUrl(avatarUrl)}
                    className="h-8 w-8 rounded-full border border-app-border object-cover"
                  />
                ) : (
                  <span
                    className="flex h-8 w-8 items-center justify-center rounded-full border border-app-border bg-app-bg text-xs font-semibold text-app-text"
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                )}

                <span className="max-w-[140px] truncate text-sm font-medium text-app-text">
                  {displayName}
                </span>

                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="cursor-pointer rounded-md px-2.5 py-1.5 text-xs font-medium text-app-muted transition-colors hover:bg-app-bg hover:text-app-text disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {signingOut ? 'Saindo...' : 'Sair'}
                </button>
              </div>
            </>
          ) : (
            <Link
              to="/login"
              className="rounded-lg border border-app-border bg-app-surface px-4 py-2 text-sm font-medium text-app-text transition-colors hover:bg-app-bg"
            >
              Entrar
            </Link>
          )}
        </div>

        <button
          type="button"
          className="inline-flex items-center justify-center rounded-lg border border-app-border bg-app-surface p-2 text-app-text hover:bg-app-bg md:hidden"
          aria-label={mobileMenuOpen ? 'Fechar menu de navegação' : 'Abrir menu de navegação'}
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
          {isAuthenticated && (
            <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-app-border bg-app-bg px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-2.5">
                {showAvatarImage && avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    referrerPolicy="no-referrer"
                    onError={() => setFailedAvatarUrl(avatarUrl)}
                    className="h-9 w-9 shrink-0 rounded-full border border-app-border object-cover"
                  />
                ) : (
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-app-border bg-app-surface text-xs font-semibold text-app-text"
                    aria-hidden="true"
                  >
                    {initials}
                  </span>
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-app-text">{displayName}</p>
                  {userEmail && (
                    <p className="truncate text-xs text-app-muted">{userEmail}</p>
                  )}
                </div>
              </div>

              <Link
                to="/plano"
                onClick={() => setMobileMenuOpen(false)}
                className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-900"
              >
                <span aria-hidden="true">⚡</span>
                <span>{creditsLabel}</span>
              </Link>
            </div>
          )}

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

            {isAuthenticated ? (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                className="mt-2 w-full cursor-pointer rounded-lg border border-app-border bg-app-bg px-3 py-2 text-center text-sm font-medium text-app-muted transition-colors hover:text-app-text disabled:cursor-not-allowed disabled:opacity-60"
              >
                {signingOut ? 'Saindo...' : 'Sair'}
              </button>
            ) : !loading ? (
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="mt-2 rounded-lg border border-app-border bg-app-bg px-3 py-2 text-center text-sm font-medium text-app-text"
              >
                Entrar
              </Link>
            ) : null}
          </nav>
        </div>
      )}
    </header>
  );
}
