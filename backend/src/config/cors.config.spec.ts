import { isOriginAllowed, resolveAllowedOrigins } from './cors.config';

const PRODUCTION_ORIGIN = 'https://frontend-topaz-omega-83.vercel.app';
const PREVIEW_ORIGIN = 'https://frontend-6yjeylx4m-mye270419s-projects.vercel.app';
const FOREIGN_ORIGIN = 'https://evil.example.com';

describe('resolveAllowedOrigins', () => {
  it('always allows local development origins', () => {
    const origins = resolveAllowedOrigins('');

    expect(origins).toContain('http://localhost:3000');
    expect(origins).toContain('http://127.0.0.1:3000');
  });

  it('splits, trims, normalizes trailing slashes and deduplicates', () => {
    const origins = resolveAllowedOrigins(
      ` ${PRODUCTION_ORIGIN}/ , ${PRODUCTION_ORIGIN} ,https://frontend-*.vercel.app/`,
    );

    expect(origins).toContain(PRODUCTION_ORIGIN);
    expect(origins).toContain('https://frontend-*.vercel.app');
    expect(origins.filter((origin) => origin === PRODUCTION_ORIGIN)).toHaveLength(1);
  });
});

describe('isOriginAllowed', () => {
  const allowedOrigins = resolveAllowedOrigins(
    `${PRODUCTION_ORIGIN},https://frontend-*.vercel.app`,
  );

  it('allows requests without Origin (curl, server-to-server)', () => {
    expect(isOriginAllowed(undefined, allowedOrigins)).toBe(true);
    expect(isOriginAllowed('', allowedOrigins)).toBe(true);
  });

  it('allows exact configured origins', () => {
    expect(isOriginAllowed(PRODUCTION_ORIGIN, allowedOrigins)).toBe(true);
    expect(isOriginAllowed('http://localhost:3000', allowedOrigins)).toBe(true);
  });

  it('allows Vercel preview origins through the wildcard pattern', () => {
    expect(isOriginAllowed(PREVIEW_ORIGIN, allowedOrigins)).toBe(true);
  });

  it('rejects unknown origins', () => {
    expect(isOriginAllowed(FOREIGN_ORIGIN, allowedOrigins)).toBe(false);
  });

  it('does not treat the wildcard as a generic match-all', () => {
    const wildcardOnly = ['https://frontend-*.vercel.app'];

    expect(isOriginAllowed('https://evil-frontend-xyz.vercel.app', wildcardOnly)).toBe(false);
    expect(isOriginAllowed('https://frontend-abc.vercel.app', wildcardOnly)).toBe(true);
  });
});
