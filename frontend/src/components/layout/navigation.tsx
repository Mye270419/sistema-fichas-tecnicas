'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

interface NavigationItem {
  href: string;
  label: string;
}

const NAVIGATION_ITEMS: NavigationItem[] = [
  { href: '/', label: 'Panel' },
  { href: '/departments', label: 'Departamentos' },
  { href: '/sheets', label: 'Fichas técnicas' },
  { href: '/cronograma', label: 'Cronograma' },
];

function isItemActive(pathname: string, href: string): boolean {
  if (href === '/') {
    return pathname === href;
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function Navigation({ username, isSupervisor, onLogout, isLoggingOut }: {
  username: string;
  isSupervisor: boolean;
  onLogout: () => void;
  isLoggingOut: boolean;
}) {
  const pathname = usePathname();

  return (
    <nav aria-label="Navegación principal" className="no-print sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 sm:px-4">
        <Link href="/" className="text-base font-bold text-brand-700">
          Fichas Técnicas
        </Link>
        {!isSupervisor && <ul className="order-last grid w-full grid-cols-[.65fr_1.25fr_1.15fr_1fr] items-center gap-1 sm:order-none sm:flex sm:w-auto sm:gap-2">
          {NAVIGATION_ITEMS.map((item) => (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isItemActive(pathname, item.href) ? 'page' : undefined}
                className={`inline-flex min-h-11 w-full items-center justify-center rounded-lg px-1 text-center text-[11px] font-medium transition-colors sm:px-3 sm:text-sm ${
                  isItemActive(pathname, item.href)
                    ? 'bg-brand-50 text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>}
        <button
          type="button"
          disabled={isLoggingOut}
          onClick={onLogout}
          className="min-h-11 rounded-lg px-2 text-sm font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-50 sm:px-3"
          title={`Sesión de ${username}`}
        >
          Cerrar sesión
        </button>
      </div>
    </nav>
  );
}
