import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pagina } from "@/test/paginas";
import type { EntradaHistorial } from "@/modules/historial/types";
import { useIncidencia } from "@/modules/incidencias/hooks";
import {
  asignarOrden,
  cancelarOrden,
  crearOrden,
  empezarOrden,
  listarHistorialOrden,
  listarOrdenes,
  obtenerOrden,
  reasignarOrden,
  rechazarOrden,
  resolverOrden,
  validarOrden,
} from "@/modules/ordenes/api";
import {
  useAccionOrden,
  useCrearOrden,
  useHistorialOrden,
  useOrden,
  useOrdenes,
} from "@/modules/ordenes/hooks";
import type { FiltrosOrdenes, NuevaOrden, Orden } from "@/modules/ordenes/types";
import { useEquipos } from "@/modules/equipos/hooks";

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

const NUEVA: NuevaOrden = {
  incidenciaId: 5,
  descripcion: "Cambiar el sello del eje.",
  tecnicoId: 2,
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
      return respuestaJson(pagina([REPARAR_SELLO, REVISAR_MOTOR]));
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarOrdenes manda la página, el tamaño y el orden", async () => {
    await listarOrdenes({ page: 1, size: 5, sort: "estado,desc" });

    const parametros = new URL(String(fetchMock.mock.lastCall?.[0]), "http://localhost")
      .searchParams;
    expect(parametros.get("page")).toBe("1");
    expect(parametros.get("size")).toBe("5");
    expect(parametros.get("sort")).toBe("estado,desc");
  });

  it("listarOrdenes sin filtros pide /api/ordenes a secas", async () => {
    const ordenes = await listarOrdenes();

    expect(ordenes.contenido).toEqual([REPARAR_SELLO, REVISAR_MOTOR]);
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

    await waitFor(() =>
      expect(result.current.data?.contenido).toEqual([REPARAR_SELLO, REVISAR_MOTOR]),
    );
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

  describe("módulo de órdenes (alta)", () => {
    beforeEach(() => {
      localStorage.clear();
      fetchMock.mockReset();
      vi.stubGlobal("fetch", fetchMock);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("crearOrden envía un POST a /api/ordenes con los datos", async () => {
      fetchMock.mockImplementation(async () => respuestaJson(REPARAR_SELLO, 201));

      const orden = await crearOrden(NUEVA);

      expect(orden.id).toBe(12);
      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/ordenes");
      expect(peticion.method).toBe("POST");
      expect(JSON.parse(String(peticion.body))).toEqual(NUEVA);
    });

    it("crearOrden no envía técnico cuando no se elige", async () => {
      fetchMock.mockImplementation(async () => respuestaJson(REVISAR_MOTOR, 201));

      await crearOrden({ incidenciaId: 6, descripcion: "Revisar los rodamientos." });

      const [, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(JSON.parse(String(peticion.body))).toEqual({
        incidenciaId: 6,
        descripcion: "Revisar los rodamientos.",
      });
    });

    it("useCrearOrden refresca el listado de órdenes y la incidencia cuando termina", async () => {
      const guardadas = [REVISAR_MOTOR];
      fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
        if (peticion?.method === "POST") {
          guardadas.push(REPARAR_SELLO);
          return respuestaJson(REPARAR_SELLO, 201);
        }
        if (url === "/api/incidencias/5") return respuestaJson({ id: 5 });
        return respuestaJson(pagina(guardadas));
      });
      const { result } = renderHook(
        () => ({ lista: useOrdenes(), incidencia: useIncidencia(5), crear: useCrearOrden() }),
        { wrapper: conCliente() },
      );
      await waitFor(() => expect(result.current.lista.data?.contenido).toHaveLength(1));
      await waitFor(() => expect(result.current.incidencia.data).toBeDefined());

      act(() => result.current.crear.mutate(NUEVA));

      await waitFor(() => expect(result.current.lista.data?.contenido).toHaveLength(2));
      await waitFor(() => {
        const pedidas = fetchMock.mock.calls.filter(([url]) => url === "/api/incidencias/5");
        expect(pedidas).toHaveLength(2);
      });
    });
  });

  describe("módulo de órdenes (acciones de estado)", () => {
    beforeEach(() => {
      localStorage.clear();
      fetchMock.mockReset();
      fetchMock.mockImplementation(async () => respuestaJson(REPARAR_SELLO));
      vi.stubGlobal("fetch", fetchMock);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it.each<[string, () => Promise<Orden>, string, unknown]>([
      ["asignarOrden", () => asignarOrden(12, 2), "asignar", { tecnicoId: 2 }],
      ["reasignarOrden", () => reasignarOrden(12, 3), "reasignar", { tecnicoId: 3 }],
      [
        "resolverOrden",
        () => resolverOrden(12, "Sello cambiado"),
        "resolver",
        { resolucion: "Sello cambiado" },
      ],
      [
        "rechazarOrden",
        () => rechazarOrden(12, "No funciona"),
        "rechazar",
        { comentario: "No funciona" },
      ],
      [
        "cancelarOrden",
        () => cancelarOrden(12, "Ya no hace falta"),
        "cancelar",
        { comentario: "Ya no hace falta" },
      ],
    ])("%s envía un POST con su cuerpo", async (_nombre, llamar, accion, cuerpo) => {
      const orden = await llamar();

      expect(orden.id).toBe(12);
      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe(`/api/ordenes/12/${accion}`);
      expect(peticion.method).toBe("POST");
      expect(JSON.parse(String(peticion.body))).toEqual(cuerpo);
    });

    it.each<[string, () => Promise<Orden>, string]>([
      ["empezarOrden", () => empezarOrden(12), "empezar"],
      ["validarOrden", () => validarOrden(12), "validar"],
    ])("%s envía un POST sin cuerpo", async (_nombre, llamar, accion) => {
      await llamar();

      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe(`/api/ordenes/12/${accion}`);
      expect(peticion.method).toBe("POST");
      expect(peticion.body).toBeUndefined();
    });

    it("useAccionOrden refresca órdenes, incidencias y equipos cuando termina", async () => {
      fetchMock.mockImplementation(async (_url: string, peticion?: RequestInit) =>
        respuestaJson(peticion?.method === "POST" ? REPARAR_SELLO : []),
      );
      const { result } = renderHook(
        () => ({
          lista: useOrdenes(),
          incidencia: useIncidencia(5),
          equipos: useEquipos(),
          accion: useAccionOrden(() => validarOrden(12)),
        }),
        { wrapper: conCliente() },
      );
      await waitFor(() => expect(result.current.equipos.data).toBeDefined());
      const cuantas = (prefijo: string) =>
        fetchMock.mock.calls.filter(([url]) => String(url).startsWith(prefijo)).length;
      await waitFor(() => expect(cuantas("/api/incidencias/5")).toBe(1));

      act(() => result.current.accion.mutate());

      await waitFor(() => expect(cuantas("/api/incidencias/5")).toBe(2));
      expect(cuantas("/api/equipos")).toBe(2);
      expect(cuantas("/api/ordenes")).toBeGreaterThanOrEqual(3);
    });
  });
});
