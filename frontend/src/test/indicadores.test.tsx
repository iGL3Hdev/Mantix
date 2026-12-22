import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  listarEquiposConMasIncidencias,
  obtenerTiemposResolucion,
} from "@/modules/indicadores/api";
import { useEquiposConMasIncidencias, useTiemposResolucion } from "@/modules/indicadores/hooks";
import type { EquipoConIncidencias, TiemposResolucion } from "@/modules/indicadores/types";

const MAS_INCIDENCIAS: EquipoConIncidencias[] = [
  { equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" }, incidencias: 3 },
  { equipo: { id: 8, codigo: "PRE-002", nombre: "Prensa hidráulica" }, incidencias: 1 },
];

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

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status: 200,
    headers: { "content-type": "application/json" },
  });
}

function conCliente() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Envoltorio({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
  };
}

describe("módulo de indicadores", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      respuestaJson(
        url.startsWith("/api/indicadores/equipos-con-mas-incidencias") ? MAS_INCIDENCIAS : TIEMPOS,
      ),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarEquiposConMasIncidencias sin límite pide la ruta a secas", async () => {
    const equipos = await listarEquiposConMasIncidencias();

    expect(equipos).toEqual(MAS_INCIDENCIAS);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/indicadores/equipos-con-mas-incidencias");
  });

  it("listarEquiposConMasIncidencias manda el límite como parámetro", async () => {
    await listarEquiposConMasIncidencias(3);

    expect(fetchMock.mock.lastCall?.[0]).toBe(
      "/api/indicadores/equipos-con-mas-incidencias?limite=3",
    );
  });

  it("obtenerTiemposResolucion pide los tiempos", async () => {
    const tiempos = await obtenerTiemposResolucion();

    expect(tiempos).toEqual(TIEMPOS);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/indicadores/tiempos-resolucion");
  });

  it("useEquiposConMasIncidencias devuelve la lista cuando llega", async () => {
    const { result } = renderHook(() => useEquiposConMasIncidencias(), {
      wrapper: conCliente(),
    });

    await waitFor(() => expect(result.current.data).toEqual(MAS_INCIDENCIAS));
  });

  it("useEquiposConMasIncidencias vuelve a pedir los datos si cambia el límite", async () => {
    const { result, rerender } = renderHook(
      ({ limite }: { limite: number }) => useEquiposConMasIncidencias(limite),
      { wrapper: conCliente(), initialProps: { limite: 5 } },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());

    rerender({ limite: 10 });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(fetchMock.mock.lastCall?.[0]).toBe(
      "/api/indicadores/equipos-con-mas-incidencias?limite=10",
    );
  });

  it("useTiemposResolucion devuelve los tiempos cuando llegan", async () => {
    const { result } = renderHook(() => useTiemposResolucion(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual(TIEMPOS));
  });
});
