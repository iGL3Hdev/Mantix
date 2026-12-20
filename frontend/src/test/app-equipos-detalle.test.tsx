import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pagina } from "@/test/paginas";
import type { Equipo } from "@/modules/equipos/types";
import { routeTree } from "@/routeTree.gen";

const BOMBA: Equipo = {
  id: 7,
  codigo: "BOM-001",
  nombre: "Bomba de agua principal",
  fabricante: "Grundfos",
  modelo: "CR 10",
  numeroSerie: "A1234",
  ubicacion: { id: 1, nombre: "Planta 1 – Zona A" },
  estado: "OPERATIVO",
  fechaAlta: "2026-10-18",
};

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status: 200,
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
}

describe("Detalle de equipo en la aplicación", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      if (url === "/api/equipos/7/historial") return respuestaJson([]);
      if (url === "/api/equipos/7") return respuestaJson(BOMBA);
      if (url.startsWith("/api/equipos")) return respuestaJson(pagina([BOMBA]));
      return respuestaJson([]);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("/app/equipos/7 tiene su propia página", () => {
    const router = crearRouter("/");

    expect(router.matchRoutes("/app/equipos/7").at(-1)?.routeId).toBe("/app/equipos/$equipoId/");
  });

  it("pinta la ficha del equipo dentro del layout", async () => {
    await pintarEn("/app/equipos/7");

    expect(await screen.findByRole("heading", { name: "Bomba de agua principal" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Incidencias" })).toBeTruthy();
  });

  it("se llega al detalle pulsando el código en el listado", async () => {
    await pintarEn("/app/equipos");

    fireEvent.click(await screen.findByRole("link", { name: "BOM-001" }));

    expect(await screen.findByRole("heading", { name: "Bomba de agua principal" })).toBeTruthy();
  });

  it("el detalle tiene un enlace para volver al listado", async () => {
    await pintarEn("/app/equipos/7");

    const volver = await screen.findByRole("link", { name: "Volver a equipos" });
    expect(volver.getAttribute("href")).toBe("/app/equipos");
  });

  it("avisa si el identificador de la URL no es un número", async () => {
    await pintarEn("/app/equipos/abc");

    expect((await screen.findByRole("alert")).textContent).toContain("El equipo no existe");
  });
});
