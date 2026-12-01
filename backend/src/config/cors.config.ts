const LOCAL_ORIGINS: readonly string[] = ['http://localhost:3000', 'http://127.0.0.1:3000'];
const WILDCARD_TOKEN = '*';
const ORIGIN_SEPARATOR = ',';

/** Elimina barra final para tolerar valores como `https://app.vercel.app/`. */
function normalizeOrigin(origin: string): string {
  return origin.replace(/\/+$/, '');
}

function escapeRegExpLiteral(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Convierte un patrón con comodín (ej: `https://frontend-*.vercel.app`)
 * en una expresión regular anclada al origen completo.
 */
function buildOriginPattern(originPattern: string): RegExp {
  const source = originPattern
    .split(WILDCARD_TOKEN)
    .map(escapeRegExpLiteral)
    .join('.*');
  return new RegExp(`^${source}$`);
}

/**
 * Construye la lista de orígenes permitidos para CORS a partir de la variable
 * `FRONTEND_URL` (puede contener varios orígenes separados por comas, y
 * comodines `*` para dominios dinámicos como los previews de Vercel).
 * Los orígenes locales del entorno de desarrollo siempre se incluyen.
 */
export function resolveAllowedOrigins(frontendUrl: string): string[] {
  const configuredOrigins = frontendUrl
    .split(ORIGIN_SEPARATOR)
    .map((origin) => normalizeOrigin(origin.trim()))
    .filter((origin) => origin.length > 0);

  return Array.from(new Set([...LOCAL_ORIGINS, ...configuredOrigins]));
}

/**
 * Decide si un origen recibido está permitido.
 * - Sin `Origin` (curl, server-to-server, health checks): permitido.
 * - Coincidencia exacta o patrón con comodín `*`.
 */
export function isOriginAllowed(
  origin: string | undefined,
  allowedOrigins: readonly string[],
): boolean {
  if (origin === undefined || origin.length === 0) {
    return true;
  }

  const normalizedOrigin = normalizeOrigin(origin);

  return allowedOrigins.some((allowedOrigin) =>
    allowedOrigin.includes(WILDCARD_TOKEN)
      ? buildOriginPattern(allowedOrigin).test(normalizedOrigin)
      : normalizedOrigin === allowedOrigin,
  );
}
