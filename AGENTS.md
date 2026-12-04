# Desarrollo

- Aplicar `token-guard`, `context-tooling` y `ecc-curated`: inspecciones dirigidas,
  salidas resumidas y verificaciones proporcionales a cada cambio.
- Mantener cambios pequeños, TypeScript estricto y responsabilidades claras:
  controladores HTTP, servicios de negocio, repositorios Prisma y mappers de salida.
- Validar entradas mediante DTOs; reutilizar errores y componentes existentes.
- Reproducir los errores con una comprobación que falle antes de corregirlos.
- Backend: `npm ci`, `npm run prisma:generate`, `npm test`, `npm run lint`,
  `npm run build`, dentro de `backend/`.
- Frontend: `npm ci`, `npm run typecheck`, `npm run build`, dentro de `frontend/`.
- Destinos: frontend en Vercel, backend en Render y PostgreSQL en Neon.
- Mantener secretos fuera de Git. Ejecutar seeds solo de forma explícita y nunca
  como parte del arranque de producción.
