import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ListadoEquipos } from "@/modules/equipos/components/ListadoEquipos";
import type { Equipo } from "@/modules/equipos/types";
import type { Ubicacion } from "@/modules/ubicaciones/types";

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
const PRENSA: Equipo = {
  id: 8,
  codigo: "PRE-002",
  nombre: "Prensa hidráulica",
  fabricante: null,
  modelo: null,
  numeroSerie: null,
  ubicacion: { id: 2, nombre: "Planta 1 – Zona B" },
  estado: "AVERIADO",
  fechaAlta: "2026-10-20",
};
const UBICACIONES: Ubicacion[] = [
  { id: 1, nombre: "Planta 1 – Zona A", descripcion: "Línea de envasado" },
  { id: 2, nombre: "Planta 1 – Zona B", descripcion: null },
];

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

// El listado lleva enlaces, y un enlace solo funciona dentro de un router: montamos uno mínimo,
// con el listado en "/" y una página de detalle de mentira.
async function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const raiz = createRootRoute({ component: ListadoEquipos });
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

// Parámetros de la última petición de la lista de equipos (ignora la de ubicaciones).
function ultimosParametros() {
  const peticiones = fetchMock.mock.calls
    .map((llamada) => String(llamada[0]))
    .filter((url) => url.startsWith("/api/equipos"));
  return new URL(peticiones.at(-1) ?? "", "http://localhost").searchParams;
}

describe("ListadoEquipos", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      respuestaJson(url.startsWith("/api/ubicaciones") ? UBICACIONES : [BOMBA, PRENSA]),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llegan los equipos", async () => {
    await pintar();

    expect(screen.getByText("Cargando equipos…")).toBeTruthy();
  });

  it("muestra una fila por equipo con sus datos", async () => {
    await pintar();

    const fila = await screen.findByRole("row", { name: /BOM-001/ });
    const celdas = within(fila)
      .getAllByRole("cell")
      .map((celda) => celda.textContent);
    expect(celdas).toEqual([
      "BOM-001",
      "Bomba de agua principal",
      "Grundfos",
      "Planta 1 – Zona A",
      "Operativo",
      "18/10/2026",
    ]);
  });

  it("pone un guion donde falta un dato", async () => {
    await pintar();

    const fila = await screen.findByRole("row", { name: /PRE-002/ });
    expect(within(fila).getAllByRole("cell")[2]?.textContent).toBe("—");
    expect(within(fila).getAllByRole("cell")[4]?.textContent).toBe("Averiado");
  });

  it("filtra por estado", async () => {
    await pintar();
    await screen.findByRole("row", { name: /BOM-001/ });

    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "AVERIADO" },
    });

    await waitFor(() => expect(ultimosParametros().get("estado")).toBe("AVERIADO"));
  });

  it("filtra por ubicación", async () => {
    await pintar();
    await screen.findByRole("option", { name: "Planta 1 – Zona B" });

    fireEvent.change(screen.getByRole("combobox", { name: "Ubicación" }), {
      target: { value: "2" },
    });

    await waitFor(() => expect(ultimosParametros().get("ubicacionId")).toBe("2"));
  });

  it("busca por texto", async () => {
    await pintar();
    await screen.findByRole("row", { name: /BOM-001/ });

    fireEvent.change(screen.getByRole("searchbox", { name: "Buscar" }), {
      target: { value: "prensa" },
    });

    await waitFor(() => expect(ultimosParametros().get("q")).toBe("prensa"));
  });

  it("avisa de que todavía no hay equipos cuando no hay ninguno y no se ha filtrado", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      respuestaJson(url.startsWith("/api/ubicaciones") ? UBICACIONES : []),
    );
    await pintar();

    expect(await screen.findByText("Todavía no hay equipos.")).toBeTruthy();
  });

  it("avisa de que no hay equipos con esos filtros cuando se ha filtrado", async () => {
    fetchMock.mockImplementation(async (url: string) =>
      respuestaJson(url.startsWith("/api/ubicaciones") ? UBICACIONES : []),
    );
    await pintar();
    await screen.findByText("Todavía no hay equipos.");

    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "BAJA" },
    });

    expect(await screen.findByText("No hay equipos con estos filtros.")).toBeTruthy();
  });

  it("el código de cada equipo enlaza a su detalle", async () => {
    await pintar();

    const enlace = await screen.findByRole("link", { name: "BOM-001" });

    expect(enlace.getAttribute("href")).toBe("/app/equipos/7");
  });
});
