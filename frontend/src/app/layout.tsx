import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { SessionGate } from '@/components/layout/session-gate';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: 'Sistema de Fichas Técnicas',
    template: '%s | Fichas Técnicas',
  },
  description: 'Recepción, mantenimiento y bitácora de equipos por departamento.',
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html lang="es">
      <body className="min-h-screen">
        <SessionGate>{children}</SessionGate>
      </body>
    </html>
  );
}
