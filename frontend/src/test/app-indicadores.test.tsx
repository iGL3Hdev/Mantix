import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

async function pintarEn(ruta: string) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    history: createMemoryHistory({ initialEntries: [ruta] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

describe("Indicadores en la aplicación", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      if (url.startsWith("/api/indicadores/equipos-con-mas-incidencias")) {
        return respuestaJson([
          {
            equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" },
            incidencias: 3,
          },
        ]);
      }
      if (url.startsWith("/api/indicadores/tiempos-resolucion")) {
        return respuestaJson({
          cerradas: 2,
          mediaHoras: 4,
          porPrioridad: [
            { prioridad: "CRITICA", cerradas: 2, mediaHoras: 4 },
            { prioridad: "ALTA", cerradas: 0, mediaHoras: null },
            { prioridad: "MEDIA", cerradas: 0, mediaHoras: null },
            { prioridad: "BAJA", cerradas: 0, mediaHoras: null },
          ],
        });
      }
      return respuestaJson([]);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("/app/indicadores es su propia página", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
      history: createMemoryHistory({ initialEntries: ["/"] }),
    });

    expect(router.matchRoutes("/app/indicadores").at(-1)?.routeId).toBe("/app/indicadores/");
  });

  it("muestra el título y los dos indicadores dentro del layout", async () => {
    await pintarEn("/app/indicadores");

    expect(await screen.findByRole("heading", { name: "Indicadores" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Equipos con más incidencias" })).toBeTruthy();
    expect(screen.getByRole("heading", { name: "Tiempos de resolución" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Equipos" })).toBeTruthy();
  });

  it("enseña los datos de los dos indicadores", async () => {
    await pintarEn("/app/indicadores");

    expect(await screen.findByRole("row", { name: /BOM-001/ })).toBeTruthy();
    expect(await screen.findByText("2 incidencias cerradas · media de 4 h")).toBeTruthy();
  });
});
