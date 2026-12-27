# Especificaciones del frontend

## Stack

| Área           | Tecnología                                          |
| -------------- | --------------------------------------------------- |
| Framework      | React 19 + TanStack Start (SSR) + TanStack Router   |
| Build          | Vite 8, servidor con Nitro                          |
| Estilos        | Tailwind CSS 4, shadcn/ui (Radix), `tw-animate-css` |
| Datos          | TanStack Query                                      |
| Formularios    | React Hook Form + Zod                               |
| Iconos         | lucide-react                                        |
| Notificaciones | sonner                                              |
| Gráficos       | recharts                                            |
| Tests          | Vitest + Testing Library + jsdom                    |
| Calidad        | ESLint, Prettier, TypeScript estricto               |

Requisitos de entorno y comandos: ver el [README del frontend](../frontend/README.md). Los estilos están en [estilos.md](estilos.md).

## Estado actual

- **Landing** (`/`): página de una sola página con las secciones Inicio, Funcionalidades y Contacto. El botón «Acceder» lleva a la aplicación.
- **Aplicación** (`/app/...`): módulos de equipos, incidencias y órdenes de trabajo conectados al backend, con todas sus acciones (ver [Módulos de dominio](#módulos-de-dominio)). No hay login: el usuario que actúa se elige en un selector de la cabecera (simulado hasta la fase 2).

## Estructura

El frontend vive en `frontend/` (como el backend en `backend/`). Las rutas de este documento son relativas a esa carpeta.

```
src/
  components/   UI reutilizable (Header, Footer, Logo, AppLayout, MenuUsuario, DialogoMotivo…)
    ui/         componentes shadcn/ui
  data/         contenido y textos de la landing (content.ts)
  sections/     secciones de la landing (Hero, Features, Value, Closing, DashboardMock)
  routes/       rutas por archivos (__root.tsx, index.tsx, app.tsx y app/…)
  modules/      módulos de dominio, uno por carpeta (ver más abajo)
  hooks/        hooks compartidos (use-mobile)
  lib/          api-client, errores, formato, usuario-actual, utilidades
  test/         configuración y tests
  router.tsx    creación del router y QueryClient
  start.ts      middlewares (errores 500, CSRF en server functions)
  server.ts     entrada del servidor SSR
```

Reglas del proyecto ([AGENTS.md](../AGENTS.md)): el contenido de la landing vive en `src/data`, las secciones en `src/sections` y la UI reutilizable en `src/components`; el código de dominio va en `src/modules/<nombre>/`. Esto mantiene el contenido separado de la presentación.

## Módulos de dominio

Cada módulo sigue la misma forma, y el código de cada capa solo conoce a la siguiente:

```
modules/<nombre>/
  types.ts        tipos de la API (lo que devuelve y lo que recibe)
  api.ts          funciones que llaman a la API con apiFetch
  hooks.ts        useQuery / useMutation sobre esas funciones
  schema.ts       esquema Zod del formulario (solo si hay formulario)
  etiquetas.ts    textos legibles de los estados (si los hay)
  components/     listados, fichas, formularios y diálogos
```

| Módulo         | Qué contiene                                                                                                                                                           |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `equipos`      | Listado con filtros, ficha con historial, alta, edición, baja y reactivación. `FormularioEquipo` sirve para crear y para editar (el código no se edita).                  |
| `incidencias`  | Listado con filtros, ficha con órdenes e historial, alta, cambio de prioridad (`DialogoPrioridad`), descartar y reabrir. En la ficha también está «Crear orden».          |
| `ordenes`      | Listado con filtros por estado y técnico, ficha con historial, alta (`DialogoOrden`) y las siete acciones de estado. `DialogoTecnico` sirve para asignar y reasignar.    |
| `indicadores`  | Solo lectura: `EquiposConMasIncidencias` y `TiemposDeResolucion`, dos bloques independientes con sus cuatro estados (cargando, error, vacío y datos). Las horas se muestran con coma decimal. No se invalidan desde otras acciones: se piden cada vez que se abre la página. |
| `historial`    | `ListaHistorial`, compartida por las tres fichas. Solo las entradas `CAMBIO_TECNICO` traducen el id del técnico a su nombre y piden la lista de usuarios.                |
| `usuarios`     | Lista de usuarios (con caché de cinco minutos) y `useUsuarioActual`.                                                                                                    |
| `ubicaciones`  | Lista de ubicaciones, para el formulario y el filtro del listado de equipos.                                                                                            |

### Claves de TanStack Query

Todo cuelga de un prefijo por módulo, para refrescar un grupo entero con una sola invalidación:

| Clave                              | Datos                              |
| ---------------------------------- | ---------------------------------- |
| `["equipos", filtros]`             | Listado de equipos                 |
| `["equipos", id]`                  | Ficha de un equipo                 |
| `["incidencias", filtros]` / `id`  | Listado y ficha de incidencias     |
| `["ordenes", filtros]` / `id`      | Listado y ficha de órdenes         |
| `[…, id, "historial"]`             | Historial de una entidad           |
| `["usuarios"]`, `["ubicaciones"]`  | Catálogos                          |

Qué se refresca al escribir, porque una acción en una entidad mueve a las otras (reglas RN-10, RN-11 y RN-18 de [backend.md](backend.md)):

| Acción                                                        | Refresca                              |
| ------------------------------------------------------------- | ------------------------------------- |
| Equipos: alta, edición, baja, reactivación                    | equipos                               |
| Incidencias: alta, prioridad, descartar, reabrir              | incidencias **y equipos** (RN-10/11)  |
| Órdenes: alta y todas las acciones de estado (`useAccionOrden`) | órdenes, incidencias **y equipos**   |

## Enrutado

- Rutas basadas en archivos en `src/routes`; `routeTree.gen.ts` se genera automáticamente (al arrancar `npm run dev`) y no se edita a mano.
- `__root.tsx` define el documento HTML (`lang="es"`), metadatos, fuentes, el `QueryClientProvider`, y las pantallas de 404 y de error.
- Cada ruta declara su `head` (título, descripción, Open Graph).
- Alias de imports: `@/` apunta a `src/`.
- `app.tsx` es el layout de la aplicación (barra lateral y menú de usuario con «Cerrar sesión») y se pinta solo en el navegador (`ssr: false`).

| Ruta                              | Pantalla                          |
| --------------------------------- | --------------------------------- |
| `/`                               | Landing                           |
| `/app`                            | Redirige a equipos                |
| `/app/equipos`                    | Listado                           |
| `/app/equipos/nuevo`              | Alta                              |
| `/app/equipos/$equipoId`          | Ficha                             |
| `/app/equipos/$equipoId/editar`   | Edición                           |
| `/app/incidencias`                | Listado                           |
| `/app/incidencias/nueva`          | Alta                              |
| `/app/incidencias/$incidenciaId`  | Ficha                             |
| `/app/ordenes`                    | Listado                           |
| `/app/ordenes/$ordenId`           | Ficha                             |
| `/app/indicadores`                | Equipos con más incidencias y tiempos de resolución |

Las rutas fijas (`nuevo`, `nueva`) ganan a las dinámicas (`$equipoId`, `$incidenciaId`). Una orden se crea desde la ficha de su incidencia, no desde una ruta propia.

## Llamadas a la API

- `src/lib/api-client.ts` ofrece `apiFetch(ruta, { metodo, cuerpo, params })`: añade el prefijo `/api`, la cookie de sesión, el token CSRF (cabecera `X-XSRF-TOKEN`, tomado de la cookie `XSRF-TOKEN`, en las escrituras) y convierte los errores de la API (`ProblemDetail`) en un `ApiError` con `estado`, `codigo` y `errores` por campo.
- `/api` se reenvía al backend con un proxy de Nitro (`routeRules` en `vite.config.ts`), lo que evita CORS. Decisión del 2026-11-25 ([decisiones.md](decisiones.md)).
- `src/lib/errores.ts` (`mensajeDeError`) convierte un fallo en el texto que se enseña. Si no hay usuario elegido pide elegir uno en la cabecera.
- Las acciones que pueden ser rechazadas por una regla de negocio (RN-xx) enseñan el mensaje de la API en el propio diálogo, que se queda abierto; las que no tienen diálogo lo enseñan en un aviso junto a los botones.
- Los listados de equipos, incidencias y órdenes son paginados: `Pagina<T>` (`lib/paginacion.ts`), con los componentes `Paginador` y `CabeceraOrdenable`. Cambiar un filtro o el orden vuelve a la primera página, y `keepPreviousData` evita parpadeos al cambiar de página. Los desplegables que necesitan todos los equipos usan `useTodosLosEquipos` (hasta 100).
- Los botones se ofrecen según el estado de la entidad **y** el perfil del usuario (CA-36), con el hook `usePermisos` (`modules/usuarios/permisos.ts`): el responsable gestiona (crear/asignar/reasignar/validar/rechazar/cancelar órdenes, prioridad, descartar, reabrir, altas, ediciones y bajas); solo el técnico asignado ve «Empezar» y «Resolver». Mientras carga la lista de usuarios no se ofrece nada; sin usuario elegido se ofrece todo (y la API pide elegir uno). La API sigue siendo la que decide.

### Sesión y rutas protegidas

- `/login` (`routes/login.tsx`, `ssr: false`) muestra `FormularioLogin`; al iniciar sesión lleva a `/app`.
- `/app` tiene la guarda `exigirSesion` (`modules/auth/guarda.ts`) en `beforeLoad`: si no se sabe quién es (p. ej. tras recargar), pregunta a `/api/auth/me`; un 401 redirige a `/login`.
- `lib/usuario-actual.ts` guarda en memoria el id del usuario con sesión (no usa `localStorage`: la sesión es la cookie). `apiFetch` lo borra si una ruta protegida responde 401, y `AppLayout` lleva entonces a `/login`.
- `MenuUsuario` muestra quién ha entrado y cierra la sesión (`/api/auth/logout`), vaciando la caché de TanStack Query.
- En los tests, `src/test/setup.ts` sustituye la guarda por una que no hace nada; `auth.test.tsx` usa la real.

## Contenido e idioma

- Idioma de la interfaz: español.
- Los textos de la landing se definen en `src/data/content.ts` y se tipan con `NavItem` e `InfoItem`.
- Las fechas llegan de la API en UTC y se enseñan en horario de Madrid con `formatearFechaHora` y `formatearFecha` (`src/lib/formato.ts`); `legible` convierte `EN_CURSO` en «En curso».

## Accesibilidad

- Enlaces y botones con foco visible por anillo.
- `aria-label` en logo y navegación principal.
- Menú móvil conmutable desde la cabecera por debajo de `md`.
- Los campos de formularios y diálogos llevan su `Label`, y los avisos de error usan `role="alert"`.

## Manejo de errores

- Middleware de servidor que devuelve una página 500 propia si falla una petición.
- Protección CSRF en server functions.
- Error boundary y 404 en la ruta raíz.

## Pruebas

`npm test` ejecuta Vitest (entorno jsdom, setup en `src/test/setup.ts`). A fecha 2026-12-19 hay 266 tests en 30 archivos, que se escriben primero y en trozos pequeños (rojo → verde). Además de `npm test` se comprueban `npm run typecheck` y `npm run lint`: los tests no comprueban tipos.

Convenciones de los tests:

- `fetch` se sustituye por un mock (`vi.stubGlobal`) con una función `respuestaJson`; para las acciones se usa un mock con estado, que modifica su copia de los datos al recibir un `POST`, de modo que la ficha refrescada enseñe el cambio.
- Los hooks se prueban con `renderHook` dentro de un `QueryClientProvider` sin reintentos.
- Los componentes con `<Link>` necesitan un router: se monta uno mínimo en el test. Las rutas completas se prueban con `createRouter({ routeTree, history: createMemoryHistory })`.
- Se busca por rol y nombre accesible (`getByRole`), igual que lo haría una persona con un lector de pantalla.

## Ejecución con Docker

`docker compose up -d` en la raíz del repositorio levanta la base de datos, el backend y el frontend (ver `docker-compose.yml`). El frontend se sirve en el puerto 3000 (`FRONTEND_PORT`).

- `frontend/Dockerfile` compila con Node 22 y la imagen final solo lleva `.output` (el servidor de Nitro), ejecutado sin root.
- El proxy de `/api` lo fija Nitro **al compilar**: el `Dockerfile` recibe `API_URL` (en el compose, `http://backend:8080`, el nombre del servicio en la red de Docker) y `vite.config.ts` lo lee. En desarrollo no hay variable y se usa `http://localhost:8080`. Si el backend cambia de nombre o de puerto, hay que reconstruir la imagen.
- `vite build` falla en algunas instalaciones de Windows (error `EISDIR … readlink` al rastrear `node_modules`); dentro de Docker compila sin problema, que es donde se construye.

## Pendiente

- Login real (fase 2). Filtro «Mis órdenes» en el listado.
- Ordenar las incidencias por gravedad de prioridad (hoy no se puede: la API ordenaría por texto).
