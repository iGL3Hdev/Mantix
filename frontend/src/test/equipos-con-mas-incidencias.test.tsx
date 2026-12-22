import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EquiposConMasIncidencias } from "@/modules/indicadores/components/EquiposConMasIncidencias";
import type { EquipoConIncidencias } from "@/modules/indicadores/types";

const EQUIPOS: EquipoConIncidencias[] = [
  { equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" }, incidencias: 3 },
  { equipo: { id: 8, codigo: "PRE-002", nombre: "Prensa hidráulica" }, incidencias: 1 },
];

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

// El componente lleva enlaces, y un enlace solo funciona dentro de un router: montamos uno mínimo,
// con el componente en "/" y una página de detalle de mentira.
async function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const raiz = createRootRoute({ component: EquiposConMasIncidencias });
  const detalle = createRoute({
    getParentRoute: () => raiz,
    path: "/app/equipos/$equipoId",
    component: () => <p>Detalle</p>,
  });
  const router = createRouter({
    routeTree: raiz.addChildren([detalle]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe("EquiposConMasIncidencias", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => respuestaJson(EQUIPOS));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tiene su título", async () => {
    await pintar();

    expect(
      await screen.findByRole("heading", { name: "Equipos con más incidencias" }),
    ).toBeTruthy();
  });

  it("indica que está cargando mientras llegan los datos", async () => {
    await pintar();

    expect(screen.getByText("Cargando…")).toBeTruthy();
  });

  it("muestra una fila por equipo con su código, su nombre y su número de incidencias", async () => {
    await pintar();

    const fila = await screen.findByRole("row", { name: /BOM-001/ });
    const celdas = within(fila)
      .getAllByRole("cell")
      .map((celda) => celda.textContent);
    expect(celdas).toEqual(["BOM-001", "Bomba de agua principal", "3"]);
    expect(screen.getByRole("row", { name: /PRE-002/ })).toBeTruthy();
  });

  it("el código de cada equipo enlaza a su ficha", async () => {
    await pintar();

    const enlace = await screen.findByRole("link", { name: "BOM-001" });

    expect(enlace.getAttribute("href")).toBe("/app/equipos/7");
  });

  it("avisa de que todavía no hay incidencias cuando la lista viene vacía", async () => {
    fetchMock.mockImplementation(async () => respuestaJson([]));
    await pintar();

    expect(await screen.findByText("Todavía no hay incidencias.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("avisa si no se pueden cargar los datos", async () => {
    fetchMock.mockImplementation(async () =>
      respuestaJson({ codigo: "ERROR_INTERNO", detail: "Error." }, 500),
    );
    await pintar();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se han podido cargar los equipos.",
    );
  });
});
