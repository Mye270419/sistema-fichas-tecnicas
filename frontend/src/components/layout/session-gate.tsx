'use client';

import { FormEvent, ReactNode, useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { endSession, fetchSession, startSession } from '@/lib/api-client';
import { ApiRequestError, toErrorMessage } from '@/lib/errors';
import { clearSessionToken, readSessionToken, saveSessionToken, SESSION_ENDED_EVENT } from '@/lib/session';
import type { Session } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { LoadingState } from '@/components/ui/loading-state';
import { Navigation } from './navigation';
import { SupervisionDashboard } from './supervision-dashboard';

export function SessionGate({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [passwordVisible, setPasswordVisible] = useState(false);
  const isSupervisor = session?.role === 'SUPERVISOR';

  useEffect(() => {
    if (isSupervisor && pathname !== '/') router.replace('/');
  }, [isSupervisor, pathname, router]);

  useEffect(() => {
    let active = true;
    function handleSessionEnded() {
      setSession(null);
      setError(null);
    }
    window.addEventListener(SESSION_ENDED_EVENT, handleSessionEnded);
    async function restore() {
      try {
        if (readSessionToken()) {
          const currentSession = await fetchSession();
          if (active) setSession(currentSession);
        }
      } catch (caught) {
        if (active && !(caught instanceof ApiRequestError && caught.status === 401)) {
          setError(toErrorMessage(caught));
        }
      } finally {
        if (active) setChecking(false);
      }
    }
    void restore();
    return () => {
      active = false;
      window.removeEventListener(SESSION_ENDED_EVENT, handleSessionEnded);
    };
  }, []);

  useEffect(() => {
    if (!session) return;
    const timeout = window.setTimeout(clearSessionToken, Math.max(0, Date.parse(session.expiresAt) - Date.now()));
    return () => window.clearTimeout(timeout);
  }, [session]);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setError(null);
    setBusy(true);
    try {
      const { token, ...currentSession } = await startSession(
        String(data.get('username') ?? '').trim(),
        String(data.get('password') ?? ''),
      );
      saveSessionToken(token);
      setPasswordVisible(false);
      setSession(currentSession);
    } catch (caught) {
      setError(toErrorMessage(caught));
    } finally {
      setBusy(false);
    }
  }

  async function handleLogout() {
    setBusy(true);
    setError(null);
    try {
      await endSession();
      clearSessionToken();
    } catch (caught) {
      if (!(caught instanceof ApiRequestError && caught.status === 401)) {
        setError('No se pudo cerrar la sesión. Vuelve a intentarlo.');
      }
    } finally {
      setBusy(false);
    }
  }

  if (checking) return <LoadingState message="Comprobando sesión..." />;

  if (!session) {
    return (
      <main className="mx-auto max-w-md px-4 py-16 sm:py-24">
        <Card title="Fichas técnicas" description="Inicia sesión con tu cuenta de soporte o supervisión.">
          <form onSubmit={handleLogin} className="mt-3 flex flex-col gap-4">
            <Input label="Usuario" name="username" autoComplete="username" autoCapitalize="none" maxLength={80} required />
            <div className="relative">
              <Input id="login-password" label="Contraseña" name="password" className="pr-24"
                type={passwordVisible ? 'text' : 'password'} autoComplete="current-password"
                autoCapitalize="none" autoCorrect="off" spellCheck={false} maxLength={200} required />
              <button type="button" aria-controls="login-password"
                aria-label={passwordVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                className="absolute bottom-0 right-0.5 min-h-11 rounded-lg px-3 text-sm font-semibold text-brand-700 hover:bg-brand-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-600"
                onClick={() => setPasswordVisible((visible) => !visible)}>
                {passwordVisible ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>
            {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <Button type="submit" isLoading={busy}>Iniciar sesión</Button>
          </form>
          <a className="mt-4 inline-block text-sm text-brand-700 underline" href="/manual-usuario.html" target="_blank" rel="noopener noreferrer">
            Manual de usuario
          </a>
        </Card>
      </main>
    );
  }

  return (
    <>
      <Navigation username={session.username} isSupervisor={isSupervisor} onLogout={handleLogout} isLoggingOut={busy} />
      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-4 sm:py-8">
        {error && <p role="alert" className="no-print mb-4 text-sm text-red-700">{error}</p>}
        {isSupervisor ? <SupervisionDashboard /> : children}
      </main>
    </>
  );
}
