import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { TiemposDeResolucion } from "@/modules/indicadores/components/TiemposDeResolucion";
import type { TiemposResolucion } from "@/modules/indicadores/types";

const TIEMPOS: TiemposResolucion = {
  cerradas: 3,
  mediaHoras: 5.3,
  porPrioridad: [
    { prioridad: "CRITICA", cerradas: 2, mediaHoras: 3 },
    { prioridad: "ALTA", cerradas: 0, mediaHoras: null },
    { prioridad: "MEDIA", cerradas: 0, mediaHoras: null },
    { prioridad: "BAJA", cerradas: 1, mediaHoras: 10 },
  ],
};

const SIN_CERRADAS: TiemposResolucion = {
  cerradas: 0,
  mediaHoras: null,
  porPrioridad: TIEMPOS.porPrioridad.map((p) => ({ ...p, cerradas: 0, mediaHoras: null })),
};

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <TiemposDeResolucion />
    </QueryClientProvider>,
  );
}

describe("TiemposDeResolucion", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async () => respuestaJson(TIEMPOS));
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tiene su título", async () => {
    pintar();

    expect(await screen.findByRole("heading", { name: "Tiempos de resolución" })).toBeTruthy();
  });

  it("indica que está cargando mientras llegan los datos", () => {
    pintar();

    expect(screen.getByText("Cargando…")).toBeTruthy();
  });

  it("resume cuántas incidencias hay cerradas y la media, con coma decimal", async () => {
    pintar();

    expect(await screen.findByText("3 incidencias cerradas · media de 5,3 h")).toBeTruthy();
  });

  it("habla en singular cuando solo hay una cerrada", async () => {
    fetchMock.mockImplementation(async () =>
      respuestaJson({ ...TIEMPOS, cerradas: 1, mediaHoras: 10 }),
    );
    pintar();

    expect(await screen.findByText("1 incidencia cerrada · media de 10 h")).toBeTruthy();
  });

  it("muestra una fila por prioridad, de más a menos grave, con sus cerradas y su media", async () => {
    pintar();

    const critica = await screen.findByRole("row", { name: /Crítica/ });
    expect(
      within(critica)
        .getAllByRole("cell")
        .map((celda) => celda.textContent),
    ).toEqual(["Crítica", "2", "3 h"]);

    const baja = screen.getByRole("row", { name: /Baja/ });
    expect(
      within(baja)
        .getAllByRole("cell")
        .map((celda) => celda.textContent),
    ).toEqual(["Baja", "1", "10 h"]);
  });

  it("pone un guion en la media de una prioridad sin incidencias cerradas", async () => {
    pintar();

    const alta = await screen.findByRole("row", { name: /Alta/ });

    expect(
      within(alta)
        .getAllByRole("cell")
        .map((celda) => celda.textContent),
    ).toEqual(["Alta", "0", "—"]);
  });

  it("avisa de que todavía no hay incidencias cerradas, sin tabla", async () => {
    fetchMock.mockImplementation(async () => respuestaJson(SIN_CERRADAS));
    pintar();

    expect(await screen.findByText("Todavía no hay incidencias cerradas.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
  });

  it("avisa si no se pueden cargar los datos", async () => {
    fetchMock.mockImplementation(async () =>
      respuestaJson({ codigo: "ERROR_INTERNO", detail: "Error." }, 500),
    );
    pintar();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se han podido cargar los tiempos.",
    );
  });
});
