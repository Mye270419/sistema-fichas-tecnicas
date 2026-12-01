const LOCAL_ORIGINS: readonly string[] = ['http://localhost:3000', 'http://127.0.0.1:3000'];

/**
 * Construye la lista de orígenes permitidos para CORS a partir de la variable
 * `FRONTEND_URL` (puede contener varios orígenes separados por comas).
 * Los orígenes locales del entorno de desarrollo siempre se incluyen.
 */
export function resolveAllowedOrigins(frontendUrl: string): string[] {
  const configuredOrigins = frontendUrl
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);

  return Array.from(new Set([...LOCAL_ORIGINS, ...configuredOrigins]));
}
