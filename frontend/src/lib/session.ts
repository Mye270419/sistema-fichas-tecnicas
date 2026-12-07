const SESSION_TOKEN_KEY = 'fichas.session';
export const SESSION_ENDED_EVENT = 'fichas:session-ended';

export function readSessionToken(): string | null {
  return typeof window === 'undefined' ? null : window.sessionStorage.getItem(SESSION_TOKEN_KEY);
}

export function saveSessionToken(token: string): void {
  window.sessionStorage.setItem(SESSION_TOKEN_KEY, token);
}

export function clearSessionToken(): void {
  window.sessionStorage.removeItem(SESSION_TOKEN_KEY);
  window.dispatchEvent(new Event(SESSION_ENDED_EVENT));
}
