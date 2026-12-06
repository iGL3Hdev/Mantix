import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listarEquipos, listarHistorialEquipo, obtenerEquipo } from "@/modules/equipos/api";
import { useEquipo, useEquipos, useHistorialEquipo } from "@/modules/equipos/hooks";
import type { Equipo, FiltrosEquipos } from "@/modules/equipos/types";
import type { EntradaHistorial } from "@/modules/historial/types";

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
const ALTA: EntradaHistorial = {
  id: 1,
  tipoEntidad: "EQUIPO",
  entidadId: 7,
  accion: "ALTA",
  varloAnterior: null,
  valorNuevo: "OPERATIVO",
  origenId: null,
  usuario: { id: 1, nombre: "Luis Gómez" },
  fecha: "2026-10-18T12:00:00Z",
  comentario: null,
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

function urlPedida(llamada: number) {
  return new URL(String(fetchMock.mock.calls[llamada]?.[0]), "http://localhost");
}

describe("módulo de equipos", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      respuestaJson(url.startsWith("/api/equipos/") ? BOMBA : [BOMBA, PRENSA]),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarEquipos sin filtros pide /api/equipos a secas", async () => {
    const equipos = await listarEquipos();

    expect(equipos).toEqual([BOMBA, PRENSA]);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/equipos");
  });

  it("listarEquipos manda los filtros como parámetros", async () => {
    await listarEquipos({ estado: "AVERIADO", ubicacionId: 2, q: "prensa" });

    const parametros = urlPedida(0).searchParams;
    expect(parametros.get("estado")).toBe("AVERIADO");
    expect(parametros.get("ubicacionId")).toBe("2");
    expect(parametros.get("q")).toBe("prensa");
  });

  it("obtenerEquipo pide el equipo por su id", async () => {
    const equipo = await obtenerEquipo(7);

    expect(equipo).toEqual(BOMBA);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/equipos/7");
  });

  it("useEquipos devuelve la lista cuando llega", async () => {
    const { result } = renderHook(() => useEquipos(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual([BOMBA, PRENSA]));
  });

  it("useEquipos vuelve a pedir los datos cuando cambian los filtros", async () => {
    const { result, rerender } = renderHook(
      ({ filtros }: { filtros: FiltrosEquipos }) => useEquipos(filtros),
      { wrapper: conCliente(), initialProps: { filtros: {} } },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());

    rerender({ filtros: { estado: "AVERIADO" } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(urlPedida(1).searchParams.get("estado")).toBe("AVERIADO");
  });

  it("useEquipo devuelve el equipo pedido", async () => {
    const { result } = renderHook(() => useEquipo(7), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data?.codigo).toBe("BOM-001"));
  });

  it("ListarHistorialEquipo pide el historial del equipo", async () => {
    fetchMock.mockImplementation(async () => respuestaJson([ALTA]));

    const historial = await listarHistorialEquipo(7);

    expect(historial).toEqual([ALTA]);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/equipos/7/historial");
  });

  it("useHistorialEquipo devuelve el historial cuando llega", async () => {
    fetchMock.mockImplementation(async () => respuestaJson([ALTA]));

    const { result } = renderHook(() => useHistorialEquipo(7), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual([ALTA]));
  });
});
