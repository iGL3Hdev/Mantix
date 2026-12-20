import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setUsuarioId } from "@/lib/usuario-actual";
import type { Equipo } from "@/modules/equipos/types";
import { routeTree } from "@/routeTree.gen";

const ORIGINAL: Equipo = {
  id: 11,
  codigo: "ETI-001",
  nombre: "Etiquetadora",
  fabricante: "Krones",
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
// El equipo tal como lo tiene el "servidor"; el PUT lo modifica.
let actual: Equipo;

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

describe("Edición de equipo en la aplicación", () => {
  beforeEach(() => {
    localStorage.clear();
    actual = ORIGINAL;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (peticion?.method === "PUT") {
        actual = { ...actual, ...JSON.parse(String(peticion.body)), ubicacion: actual.ubicacion };
        return respuestaJson(actual);
      }
      if (url === "/api/ubicaciones") {
        return respuestaJson([{ id: 2, nombre: "Planta 1 – Zona B", descripcion: null }]);
      }
      if (url === "/api/usuarios") return respuestaJson(USUARIOS);
      if (url === "/api/equipos/11/historial") return respuestaJson([]);
      if (url === "/api/equipos/11") return respuestaJson(actual);
      return respuestaJson([]);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("/app/equipos/11/editar es su propia página", () => {
    const router = crearRouter("/");

    expect(router.matchRoutes("/app/equipos/11/editar").at(-1)?.routeId).toBe(
      "/app/equipos/$equipoId/editar/",
    );
  });

  it("muestra el formulario con los datos del equipo y un enlace para volver", async () => {
    await pintarEn("/app/equipos/11/editar");

    expect(await screen.findByRole("heading", { name: "Editar equipo" })).toBeTruthy();
    expect(((await screen.findByLabelText("Nombre")) as HTMLInputElement).value).toBe(
      "Etiquetadora",
    );
    expect((screen.getByLabelText("Código") as HTMLInputElement).disabled).toBe(true);
    expect(screen.getByRole("link", { name: "Volver al equipo" }).getAttribute("href")).toBe(
      "/app/equipos/11",
    );
  });

  it("al guardar, vuelve a la ficha con los cambios", async () => {
    const router = await pintarEn("/app/equipos/11/editar");
    await screen.findByRole("option", { name: "Planta 1 – Zona B" });
    fireEvent.change(await screen.findByLabelText("Nombre"), {
      target: { value: "Etiquetadora 2" },
    });

    fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

    expect(await screen.findByRole("heading", { name: "Etiquetadora 2" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/app/equipos/11");
  });

  it("no deja editar un equipo de baja (RN-14)", async () => {
    actual = { ...ORIGINAL, estado: "BAJA" };
    await pintarEn("/app/equipos/11/editar");

    expect((await screen.findByRole("alert")).textContent).toContain("de baja");
    expect(screen.queryByRole("button", { name: "Guardar cambios" })).toBeNull();
  });

  it("la ficha tiene un enlace que lleva a la edición", async () => {
    await pintarEn("/app/equipos/11");

    const enlace = await screen.findByRole("link", { name: "Editar" });

    expect(enlace.getAttribute("href")).toBe("/app/equipos/11/editar");
  });

  it("la ficha de un equipo de baja no ofrece editarlo", async () => {
    actual = { ...ORIGINAL, estado: "BAJA" };
    await pintarEn("/app/equipos/11");
    await screen.findByRole("heading", { name: "Etiquetadora" });

    expect(screen.queryByRole("link", { name: "Editar" })).toBeNull();
  });

  it("la ficha no ofrece editar a un técnico", async () => {
    setUsuarioId(2);
    await pintarEn("/app/equipos/11");
    await screen.findByRole("heading", { name: "Etiquetadora" });
    await waitFor(() =>
      expect(fetchMock.mock.calls.some(([url]) => url === "/api/usuarios")).toBe(true),
    );

    expect(screen.queryByRole("link", { name: "Editar" })).toBeNull();
  });
});
