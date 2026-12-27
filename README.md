# Mantix

Gestión del mantenimiento industrial: equipos, incidencias y órdenes de trabajo, con su historial y las reglas de estado.

## Estructura

| Carpeta     | Contenido                                                   |
| ----------- | ----------------------------------------------------------- |
| `frontend/` | Aplicación web: React, TanStack Start, Vite y Tailwind CSS  |
| `backend/`  | API REST: Spring Boot, JPA, Flyway y MySQL                  |
| `docs/`     | Guía, plan de trabajo, decisiones y especificaciones        |

## Arranque con Docker

Con Docker Desktop abierto, desde la raíz del repositorio:

```powershell
docker compose up -d --build
```

Levanta los tres servicios (base de datos, backend y frontend) y no necesita ningún archivo `.env`:

| Servicio    | Contenedor        | Dirección                                      |
| ----------- | ----------------- | ---------------------------------------------- |
| Aplicación  | `mantix-frontend` | http://localhost:3000 (la API cuelga de `/api`) |
| API         | `mantix-backend`  | http://localhost:8080                          |
| MySQL       | `mantix-db`       | `localhost:3309` (usuario y clave `mantix`)    |

- Los datos se guardan en el volumen `mantix-datos`: `docker compose down` los conserva y `docker compose down -v` los borra.
- Para cambiar contraseñas o puertos, copia `.env.example` como `.env` y ajústalo (el `.env` no se sube al repositorio).
- La primera vez Flyway crea las tablas y carga un responsable, tres técnicos y tres ubicaciones. Se entra por `/login` con el correo de un usuario y la contraseña de desarrollo `mantix-dev` (solo para desarrollo): `luis@mantix.local` (responsable), `ana@mantix.local` y `pablo@mantix.local` (técnicos). `marta@mantix.local` está inactiva y no puede iniciar sesión.
- Para desarrollar con recarga en caliente, mira los README de cada carpeta. La base de datos de `backend/README.md` usa el mismo nombre de contenedor (`mantix-db`) que el compose: usa uno u otro, no los dos a la vez.

## Desarrollo sin Docker para el código

- **Backend:** [`backend/README.md`](backend/README.md) (MySQL en Docker y `mvnw spring-boot:run`).
- **Frontend:** [`frontend/README.md`](frontend/README.md) (`npm install` y `npm run dev`).

## Documentación

- [Guía del proyecto](docs/Guía.md)
- [Plan de trabajo](docs/plan-de-trabajo.md)
- [Decisiones](docs/decisiones.md)
- [Especificación del backend](docs/backend.md), [del frontend](docs/frontend.md) y [estilos](docs/estilos.md)
