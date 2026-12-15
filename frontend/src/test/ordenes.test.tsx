import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { EntradaHistorial } from "@/modules/historial/types";
import { listarHistorialOrden, listarOrdenes, obtenerOrden } from "@/modules/ordenes/api";
import { useHistorialOrden, useOrden, useOrdenes } from "@/modules/ordenes/hooks";
import type { FiltrosOrdenes, Orden } from "@/modules/ordenes/types";

const REPARAR_SELLO: Orden = {
  id: 12,
  incidencia: { id: 5, titulo: "Fuga en el sello" },
  equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" },
  descripcion: "Cambiar el sello del eje.",
  resolucion: null,
  estado: "ASIGNADA",
  creadaPor: { id: 1, nombre: "Luis Gómez" },
  tecnico: { id: 2, nombre: "Ana Ruiz" },
  fechaCreacion: "2026-10-18T10:00:00Z",
  fechaInicio: null,
  fechaFin: null,
};
const REVISAR_MOTOR: Orden = {
  ...REPARAR_SELLO,
  id: 13,
  incidencia: { id: 6, titulo: "Ruido en el motor" },
  descripcion: "Revisar los rodamientos.",
  estado: "PENDIENTE",
  tecnico: null,
};
const ALTA: EntradaHistorial = {
  id: 1,
  tipoEntidad: "ORDEN",
  entidadId: 12,
  accion: "ALTA",
  valorAnterior: null,
  valorNuevo: "PENDIENTE",
  origenId: null,
  usuario: { id: 1, nombre: "Luis Gómez" },
  fecha: "2026-10-18T10:00:00Z",
  comentario: null,
};

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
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

describe("módulo de órdenes (lectura)", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith("/historial")) return respuestaJson([ALTA]);
      if (url.startsWith("/api/ordenes/")) return respuestaJson(REPARAR_SELLO);
      return respuestaJson([REPARAR_SELLO, REVISAR_MOTOR]);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarOrdenes sin filtros pide /api/ordenes a secas", async () => {
    const ordenes = await listarOrdenes();

    expect(ordenes).toEqual([REPARAR_SELLO, REVISAR_MOTOR]);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/ordenes");
  });

  it("listarOrdenes manda los filtros como parámetros", async () => {
    await listarOrdenes({ estado: "EN_CURSO", tecnicoId: 2, incidenciaId: 5 });

    const parametros = urlPedida(0).searchParams;
    expect(parametros.get("estado")).toBe("EN_CURSO");
    expect(parametros.get("tecnicoId")).toBe("2");
    expect(parametros.get("incidenciaId")).toBe("5");
  });

  it("obtenerOrden pide la orden por su id", async () => {
    const orden = await obtenerOrden(12);

    expect(orden).toEqual(REPARAR_SELLO);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/ordenes/12");
  });

  it("listarHistorialOrden pide el historial de la orden", async () => {
    const historial = await listarHistorialOrden(12);

    expect(historial).toEqual([ALTA]);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/ordenes/12/historial");
  });

  it("useOrdenes devuelve la lista cuando llega", async () => {
    const { result } = renderHook(() => useOrdenes(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual([REPARAR_SELLO, REVISAR_MOTOR]));
  });

  it("useOrdenes vuelve a pedir los datos cuando cambian los filtros", async () => {
    const { result, rerender } = renderHook(
      ({ filtros }: { filtros: FiltrosOrdenes }) => useOrdenes(filtros),
      { wrapper: conCliente(), initialProps: { filtros: {} } },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());

    rerender({ filtros: { estado: "PENDIENTE" } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(urlPedida(1).searchParams.get("estado")).toBe("PENDIENTE");
  });

  it("useOrden devuelve la orden pedida", async () => {
    const { result } = renderHook(() => useOrden(12), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data?.descripcion).toBe("Cambiar el sello del eje."));
  });

  it("useHistorialOrden devuelve las entradas del historial", async () => {
    const { result } = renderHook(() => useHistorialOrden(12), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual([ALTA]));
  });
});
