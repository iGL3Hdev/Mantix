import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setUsuarioId } from "@/lib/usuario-actual";
import { pagina } from "@/test/paginas";
import type { Equipo } from "@/modules/equipos/types";
import { routeTree } from "@/routeTree.gen";

const CREADO: Equipo = {
  id: 11,
  codigo: "ETI-001",
  nombre: "Etiquetadora",
  fabricante: null,
  modelo: null,
  numeroSerie: null,
  ubicacion: { id: 2, nombre: "Planta 1 – Zona B" },
  estado: "OPERATIVO",
  fechaAlta: "2026-12-07",
};

const USUARIOS = [
  { id: 1, nombre: "Luis Gómez", email: "luis@mantix.test", perfil: "RESPONSABLE", activo: true },
  { id: 2, nombre: "Ana Ruiz", email: "ana@mantix.test", perfil: "TECNICO", activo: true },
];
const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

function crearRouter(ruta: string) {
  return createRouter({
    routeTree,
    context: { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    history: createMemoryHistory({ initialEntries: [ruta] }),
  });
}

async function pintarEn(ruta: string) {
  const router = crearRouter(ruta);
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

describe("Alta de equipo en la aplicación", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (peticion?.method === "POST") return respuestaJson(CREADO, 201);
      if (url === "/api/usuarios") return respuestaJson(USUARIOS);
      if (url === "/api/ubicaciones") {
        return respuestaJson([{ id: 2, nombre: "Planta 1 – Zona B", descripcion: null }]);
      }
      if (url === "/api/equipos/11/historial") return respuestaJson([]);
      if (url === "/api/equipos/11") return respuestaJson(CREADO);
      if (url.startsWith("/api/equipos")) return respuestaJson(pagina([CREADO]));
      return respuestaJson([]);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("/app/equipos/nuevo es su propia página y no se confunde con un equipo", () => {
    const router = crearRouter("/");

    expect(router.matchRoutes("/app/equipos/nuevo").at(-1)?.routeId).toBe("/app/equipos/nuevo/");
  });

  it("muestra el formulario dentro del layout, con un enlace para volver", async () => {
    await pintarEn("/app/equipos/nuevo");

    expect(await screen.findByRole("heading", { name: "Nuevo equipo" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Código" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Volver a equipos" }).getAttribute("href")).toBe(
      "/app/equipos",
    );
  });

  it("el listado tiene un botón que lleva al alta", async () => {
    await pintarEn("/app/equipos");

    const enlace = await screen.findByRole("link", { name: "Nuevo equipo" });

    expect(enlace.getAttribute("href")).toBe("/app/equipos/nuevo");
  });

  it("al guardar, lleva a la ficha del equipo creado", async () => {
    const router = await pintarEn("/app/equipos/nuevo");
    await screen.findByRole("option", { name: "Planta 1 – Zona B" });
    fireEvent.change(screen.getByLabelText("Código"), { target: { value: "ETI-001" } });
    fireEvent.change(screen.getByLabelText("Nombre"), { target: { value: "Etiquetadora" } });
    fireEvent.change(screen.getByLabelText("Ubicación"), { target: { value: "2" } });

    fireEvent.click(screen.getByRole("button", { name: "Crear equipo" }));

    expect(await screen.findByRole("heading", { name: "Etiquetadora" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/app/equipos/11");
  });

  it("el listado no ofrece dar de alta a un técnico", async () => {
    setUsuarioId(2);
    await pintarEn("/app/equipos");
    await screen.findByRole("heading", { name: "Equipos" });
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => url === "/api/usuarios")).toBe(true),
    );

    expect(screen.queryByRole("link", { name: "Nuevo equipo" })).toBeNull();
  });
});
