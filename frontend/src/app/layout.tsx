import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Navigation } from '@/components/layout/navigation';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Sistema de Fichas Técnicas',
    template: '%s | Fichas Técnicas',
  },
  description:
    'Gestión de fichas técnicas particionadas por departamento con campos extras dinámicos.',
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <Navigation />
        <main className="mx-auto max-w-7xl px-4 py-8">{children}</main>
        <footer className="no-print mx-auto max-w-7xl px-4 pb-8 text-center text-xs text-slate-400">
          Sistema de Fichas Técnicas por Departamento
        </footer>
      </body>
    </html>
  );
}
