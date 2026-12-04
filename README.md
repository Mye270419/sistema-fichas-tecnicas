# Sistema de Fichas Técnicas por Departamento

Gestión de fichas técnicas particionadas por departamento, con **campos extras
dinámicos por área**, validación estricta en servidor e interfaz reactiva
tipada de extremo a extremo.

## Stack tecnológico

| Capa | Tecnología |
| --- | --- |
| Frontend | Next.js 15 (App Router), TypeScript estricto, Tailwind CSS → **Vercel** |
| Backend | NestJS, `class-validator` / `class-transformer`, CORS dinámico → **Render** |
| Base de datos | PostgreSQL serverless **Neon** (`DATABASE_URL` con `sslmode=require`) |
| ORM | **Prisma** con migraciones y `seed` idempotente |

## Estructura del proyecto

```
sistema-fichas-tecnicas/
├── backend/                        # API REST (NestJS + Prisma)
│   ├── prisma/
│   │   ├── schema.prisma           # Modelos: Department, DepartmentFieldDefinition, TechnicalSheet
│   │   └── seed.ts                 # Seed idempotente (upsert) en español
│   └── src/
│       ├── common/                 # Filtro global de errores, mappers y utilidades
│       ├── config/                 # Resolución de CORS desde FRONTEND_URL
│       ├── prisma/                 # PrismaService (módulo global)
│       ├── departments/            # CRUD de departamentos (controller/service/repository/mapper/dto)
│       ├── field-definitions/      # Campos extras dinámicos por departamento
│       ├── technical-sheets/       # Fichas técnicas + validación dinámica de extraValues
│       │   └── helpers/            # Validador, mergers, generador de código y filtros (puros)
│       └── metrics/                # Métricas básicas por área
└── frontend/                       # Interfaz (Next.js App Router)
    └── src/
        ├── app/                    # Rutas: panel, departamentos, campos, fichas (lista/nueva/detalle/edición)
        ├── components/             # ui/, forms/ (incluye dynamic-extra-fields), sheets/, layout/
        └── lib/                    # types, api-client, constants, errors, format y hooks
```

## Requisitos

- Node.js 20 o superior y npm
- Una base de datos PostgreSQL (recomendada: Neon)

## Puesta en marcha local

### 1. Base de datos (Neon)

1. Crea un proyecto en [Neon](https://neon.tech) y una base de datos.
2. Copia el **connection string** (debe incluir `?sslmode=require`).

### 2. Backend

```bash
cd backend
cp .env.example .env        # Windows: copy .env.example .env
# Edita .env y define DATABASE_URL, FRONTEND_URL y PORT
npm install
npm run prisma:generate
npm run prisma:migrate:dev  # Crea las tablas
npm run prisma:seed         # Crea CONT, RRHH, TI + campos y fichas de ejemplo
npm run start:dev           # http://localhost:3001/api
```

### 3. Frontend

```bash
cd frontend
cp .env.example .env.local  # Windows: copy .env.example .env.local
# Define NEXT_PUBLIC_API_URL=http://localhost:3001
npm install
npm run dev                  # http://localhost:3000
```

### Comandos de calidad

```bash
# Backend
npm run lint     # Typecheck estricto (tsc --noEmit)
npm test         # Tests unitarios (validador dinámico, mergers, DI)
npm run build    # Build de producción

# Frontend
npm run typecheck
npm run build
```

## Contratos de la API (prefijo `/api`)

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET`/`POST` | `/departments` | Listar (filtro `search`, `isActive`) y crear |
| `GET`/`PATCH`/`DELETE` | `/departments/:id` | Detalle, actualizar y eliminar |
| `GET`/`POST` | `/departments/:departmentId/field-definitions` | Campos extras del área (`includeInactive=true`) |
| `PATCH`/`DELETE` | `/field-definitions/:id` | Editar/eliminar un campo extra |
| `GET`/`POST` | `/technical-sheets` | Listado paginado (`departmentId`, `status`, `search`, `page`, `limit`) y creación |
| `GET`/`PATCH`/`DELETE` | `/technical-sheets/:id` | Detalle, actualización y eliminación |
| `GET` | `/metrics/overview` | Métricas por departamento (total, activas, en revisión, archivadas) |

**Contrato de error único** (filtro global):

```json
{
  "statusCode": 400,
  "message": "Los campos extras contienen errores.",
  "details": [{ "fieldKey": "contractType", "message": "El campo \"Tipo de contrato\" es obligatorio." }],
  "timestamp": "2026-01-01T12:00:00.000Z",
  "path": "/api/technical-sheets"
}
```

## Reglas de negocio clave

- **Código automático**: si no se envía `code`, se genera `DEPARTAMENTO-0001`
  a partir del último emitido para ese departamento.
- **Validación dinámica**: al crear/actualizar una ficha, `extraValues` se
  valida contra las definiciones **activas** del departamento (obligatoriedad,
  tipo `TEXT|NUMBER|DATE|BOOLEAN|SELECT|TEXTAREA` y opciones permitidas).
- **Historial preservado**: el merge de `extraValues` solo toca las claves
  definidas activamente; los valores de campos desactivados/eliminados se
  conservan en el JSONB y se siguen mostrando en el detalle.
- **Inmutables**: `Department.code`, `DepartmentFieldDefinition.fieldKey`,
  `TechnicalSheet.code` y `TechnicalSheet.departmentId` no se modifican.

## Despliegue en la nube

### 1. Neon (base de datos)

1. Crea el proyecto y copia el connection string con `sslmode=require`.
2. (Opcional) Ejecuta las migraciones y el seed desde tu máquina:
   ```bash
   cd backend
   DATABASE_URL="postgresql://..." npm run prisma:migrate:deploy
   DATABASE_URL="postgresql://..." npm run prisma:seed
   ```

### 2. Render (backend NestJS)

El repositorio incluye `render.yaml`: puedes importarlo como **Blueprint**
para crear el backend en el plan gratuito, conectado a la BD existente en Neon.
Configura `DATABASE_URL` y `FRONTEND_URL` cuando Render los solicite.
Si creas el **Web Service** manualmente, utiliza estos valores:

| Campo | Valor |
| --- | --- |
| Root Directory | `backend` |
| Build Command | `npm ci --include=dev && npm run prisma:generate && npm run build` |
| Start Command | `npm run prisma:migrate:deploy && npm run start:prod` |
| Health Check Path | `/api/health` |
| Node Version | `22` |
| Environment | `NODE_ENV=production`, `API_PREFIX=api` |

Variables de entorno:

| Variable | Valor |
| --- | --- |
| `DATABASE_URL` | Connection string de Neon (`sslmode=require`) |
| `FRONTEND_URL` | URL de Vercel, ej. `https://tu-frontend.vercel.app` |
| `PORT` | Lo inyecta Render automáticamente |

> El CORS resuelve `FRONTEND_URL` dinámicamente (admite varios orígenes
> separados por comas) y siempre permite `localhost:3000` en desarrollo.

`GET /api/health` devuelve `200` con `{ "status": "ok" }`, sin caché ni
consultas a Neon. Comprueba que el servidor HTTP responde; no comprueba la
disponibilidad de la base de datos. La aplicación cierra sus conexiones al
recibir una señal de apagado.

Las migraciones se ejecutan antes de iniciar el servidor. Si fallan, el comando
no arranca la API. En planes que admitan `preDeployCommand`, pueden trasladarse
a ese paso ([referencia de Render](https://render.com/docs/blueprint-spec)).

El seed se ejecuta únicamente de forma manual con `npm run prisma:seed`, en una
base destinada a demostraciones. Sus `upsert` actualizan registros existentes;
ejecutarlo durante cada despliegue puede sobrescribir datos editados.

### 3. Vercel (frontend Next.js)

1. Importa el repositorio y elige **Root Directory: `frontend`**.
2. Framework preset: **Next.js** (detectado automáticamente).
3. Variable de entorno:

| Variable | Valor |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | URL del backend en Render, ej. `https://tu-backend.onrender.com` (sin `/api`) |

4. Deploy. Después apunta `FRONTEND_URL` del backend a la URL de Vercel y
   haz un redeploy para que el CORS quede actualizado.

Configura `NEXT_PUBLIC_API_URL` antes del build. Si no está definida, el cliente
utiliza `http://localhost:3001`, que solo sirve para el desarrollo local.

**Orden recomendado:** Neon → Render → Vercel → actualizar `FRONTEND_URL`.

## Pendientes de desarrollo

- **Autenticación y permisos:** los controladores actuales permiten crear,
  modificar y eliminar registros sin identificar al usuario. CORS no sustituye
  el control de acceso.
- **Códigos de fichas:** la generación consulta el último código y después
  inserta. Dos altas simultáneas pueden elegir el mismo código. Además, el orden
  lexicográfico deja de representar la secuencia al superar cuatro dígitos.
- **Cobertura:** existen pruebas de helpers, CORS e integración de módulos;
  faltan pruebas de las operaciones de negocio con PostgreSQL y del frontend.
- **Configuración del frontend:** conviene validar la URL de la API para detectar
  una variable ausente antes de desplegar.

## Decisiones de arquitectura (Clean Code / SOLID)

- **Controladores delgados**: solo enrutamiento y validación HTTP; la regla
  de negocio vive en servicios y el acceso a datos en repositorios.
- **Funciones puras y testables**: validadores de `extraValues`, mergers,
  constructores de filtros, mapeadores de respuesta y generador de códigos
  están aislados en `helpers/` con tests unitarios.
- **Cero valores mágicos**: constantes con nombre en `constants.ts`,
  etiquetas de UI en español y nombres de código en inglés.
- **Tipado estricto sin `any`**: DTOs con `class-validator`, interfaces en
  `lib/types.ts` y `strict: true` en ambos proyectos.
- **Errores consistentes**: un único filtro global en NestJS y estados
  controlados de carga/error en Next.js (`useResource`, `ErrorState`).
