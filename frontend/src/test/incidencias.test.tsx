import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import { pagina } from "@/test/paginas";
import { useEquipos } from "@/modules/equipos/hooks";
import type { Equipo } from "@/modules/equipos/types";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  crearIncidencia,
  listarHistorialIncidencia,
  listarIncidencias,
  obtenerIncidencia,
  cambiarPrioridadIncidencia,
  descartarIncidencia,
  reabrirIncidencia,
} from "@/modules/incidencias/api";
import {
  useHistorialIncidencia,
  useCrearIncidencia,
  useIncidencia,
  useIncidencias,
  useCambiarPrioridadIncidencia,
  useDescartarIncidencia,
  useReabrirIncidencia,
} from "@/modules/incidencias/hooks";
import type {
  FiltrosIncidencias,
  IncidenciaDetalle,
  NuevaIncidencia,
} from "@/modules/incidencias/types";
import type { EntradaHistorial } from "@/modules/historial/types";

const FUGA: IncidenciaDetalle = {
  id: 5,
  equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" },
  titulo: "Fuga en el sello",
  descripcion: "Gotea agua por el eje.",
  prioridad: "ALTA",
  estado: "EN_CURSO",
  reportadaPor: { id: 2, nombre: "Ana Ruiz" },
  fechaApertura: "2026-10-18T09:30:00Z",
  fechaCierre: null,
  ordenActivaId: 12,
  ordenes: [
    {
      id: 12,
      estado: "ASIGNADA",
      tecnico: { id: 2, nombre: "Ana Ruiz" },
      fechaCreacion: "2026-10-18T10:00:00Z",
    },
  ],
};
const RUIDO: IncidenciaDetalle = {
  ...FUGA,
  id: 6,
  titulo: "Ruido en el motor",
  prioridad: "BAJA",
  estado: "ABIERTA",
  ordenActivaId: null,
  ordenes: [],
};
const ALTA: EntradaHistorial = {
  id: 1,
  tipoEntidad: "INCIDENCIA",
  entidadId: 5,
  accion: "ALTA",
  valorAnterior: null,
  valorNuevo: "ABIERTA",
  origenId: null,
  usuario: { id: 2, nombre: "Ana Ruiz" },
  fecha: "2026-10-18T09:30:00Z",
  comentario: null,
};

const NUEVA: NuevaIncidencia = {
  equipoId: 7,
  titulo: "Fuga en el sello",
  descripcion: "Gotea agua por el eje.",
  prioridad: "CRITICA",
};
const BOMBA: Equipo = {
  id: 7,
  codigo: "BOM-001",
  nombre: "Bomba de agua principal",
  fabricante: null,
  modelo: null,
  numeroSerie: null,
  ubicacion: { id: 1, nombre: "Planta 1 – Zona A" },
  estado: "OPERATIVO",
  fechaAlta: "2026-10-18",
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

describe("módulo de incidencias (lectura)", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      if (url.endsWith("/historial")) return respuestaJson([ALTA]);
      if (url.startsWith("/api/incidencias/")) return respuestaJson(FUGA);
      return respuestaJson(pagina([FUGA, RUIDO]));
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarIncidencias manda la página, el tamaño y el orden", async () => {
    await listarIncidencias({ page: 1, size: 5, sort: "titulo,desc" });

    const parametros = urlPedida(0).searchParams;
    expect(parametros.get("page")).toBe("1");
    expect(parametros.get("size")).toBe("5");
    expect(parametros.get("sort")).toBe("titulo,desc");
  });

  it("listarIncidencias sin filtros pide /api/incidencias a secas", async () => {
    const incidencias = await listarIncidencias();

    expect(incidencias.contenido).toEqual([FUGA, RUIDO]);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/incidencias");
  });

  it("listarIncidencias manda los filtros como parámetros", async () => {
    await listarIncidencias({ estado: "ABIERTA", prioridad: "CRITICA", equipoId: 7 });

    const parametros = urlPedida(0).searchParams;
    expect(parametros.get("estado")).toBe("ABIERTA");
    expect(parametros.get("prioridad")).toBe("CRITICA");
    expect(parametros.get("equipoId")).toBe("7");
  });

  it("obtenerIncidencia pide la incidencia por su id", async () => {
    const incidencia = await obtenerIncidencia(5);

    expect(incidencia).toEqual(FUGA);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/incidencias/5");
  });

  it("listarHistorialIncidencia pide el historial de la incidencia", async () => {
    const historial = await listarHistorialIncidencia(5);

    expect(historial).toEqual([ALTA]);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/incidencias/5/historial");
  });

  it("useIncidencias devuelve la lista cuando llega", async () => {
    const { result } = renderHook(() => useIncidencias(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data?.contenido).toEqual([FUGA, RUIDO]));
  });

  it("useIncidencias vuelve a pedir los datos cuando cambian los filtros", async () => {
    const { result, rerender } = renderHook(
      ({ filtros }: { filtros: FiltrosIncidencias }) => useIncidencias(filtros),
      { wrapper: conCliente(), initialProps: { filtros: {} } },
    );
    await waitFor(() => expect(result.current.data).toBeDefined());

    rerender({ filtros: { prioridad: "ALTA" } });

    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(2));
    expect(urlPedida(1).searchParams.get("prioridad")).toBe("ALTA");
  });

  it("useIncidencia devuelve la incidencia pedida", async () => {
    const { result } = renderHook(() => useIncidencia(5), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data?.titulo).toBe("Fuga en el sello"));
  });

  it("useHistorialIncidencia devuelve las entradas del historial", async () => {
    const { result } = renderHook(() => useHistorialIncidencia(5), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual([ALTA]));
  });

  describe("módulo de incidencias (alta)", () => {
    beforeEach(() => {
      localStorage.clear();
      fetchMock.mockReset();
      vi.stubGlobal("fetch", fetchMock);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("crearIncidencia envía un POST a /api/incidencias con los datos", async () => {
      fetchMock.mockImplementation(async () => respuestaJson(FUGA, 201));

      const incidencia = await crearIncidencia(NUEVA);

      expect(incidencia.id).toBe(5);
      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/incidencias");
      expect(peticion.method).toBe("POST");
      expect(JSON.parse(String(peticion.body))).toEqual(NUEVA);
    });

    it("useCrearIncidencia refresca el listado de incidencias cuando termina", async () => {
      const guardadas = [RUIDO];
      fetchMock.mockImplementation(async (_url: string, peticion?: RequestInit) => {
        if (peticion?.method === "POST") {
          guardadas.push(FUGA);
          return respuestaJson(FUGA, 201);
        }
        return respuestaJson(pagina(guardadas));
      });
      const { result } = renderHook(
        () => ({ lista: useIncidencias(), crear: useCrearIncidencia() }),
        { wrapper: conCliente() },
      );
      await waitFor(() => expect(result.current.lista.data?.contenido).toHaveLength(1));

      act(() => result.current.crear.mutate(NUEVA));

      await waitFor(() => expect(result.current.lista.data?.contenido).toHaveLength(2));
    });

    it("useCrearIncidencia también refresca los equipos: abrir una crítica los avería (RN-10)", async () => {
      let estado = BOMBA.estado;
      fetchMock.mockImplementation(async (_url: string, peticion?: RequestInit) => {
        if (peticion?.method === "POST") {
          estado = "AVERIADO";
          return respuestaJson(FUGA, 201);
        }
        return respuestaJson(pagina([{ ...BOMBA, estado }]));
      });
      const { result } = renderHook(
        () => ({ equipos: useEquipos(), crear: useCrearIncidencia() }),
        { wrapper: conCliente() },
      );
      await waitFor(() =>
        expect(result.current.equipos.data?.contenido[0]?.estado).toBe("OPERATIVO"),
      );

      act(() => result.current.crear.mutate(NUEVA));

      await waitFor(() =>
        expect(result.current.equipos.data?.contenido[0]?.estado).toBe("AVERIADO"),
      );
    });

    it("useCrearIncidencia deja a disposición el error de equipo de baja (RN-14)", async () => {
      fetchMock.mockImplementation(async () =>
        respuestaJson({ codigo: "RN-14", detail: "Un equipo de baja no admite incidencias." }, 409),
      );
      const { result } = renderHook(() => useCrearIncidencia(), { wrapper: conCliente() });

      act(() => result.current.mutate(NUEVA));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.error).toMatchObject({ estado: 409, codigo: "RN-14" });
    });
  });

  describe("módulo de incidencias (acciones)", () => {
    beforeEach(() => {
      localStorage.clear();
      fetchMock.mockReset();
      fetchMock.mockImplementation(async () => respuestaJson(FUGA));
      vi.stubGlobal("fetch", fetchMock);
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    it("cambiarPrioridadIncidencia envía la prioridad y el comentario", async () => {
      await cambiarPrioridadIncidencia(5, "CRITICA", "Sube el riesgo");

      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/incidencias/5/prioridad");
      expect(peticion.method).toBe("POST");
      expect(JSON.parse(String(peticion.body))).toEqual({
        prioridad: "CRITICA",
        comentario: "Sube el riesgo",
      });
    });

    it("cambiarPrioridadIncidencia no manda comentario si no se da", async () => {
      await cambiarPrioridadIncidencia(5, "BAJA");

      const [, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(JSON.parse(String(peticion.body))).toEqual({ prioridad: "BAJA" });
    });

    it("descartarIncidencia envía el motivo a /descartar", async () => {
      await descartarIncidencia(5, "Duplicada");

      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/incidencias/5/descartar");
      expect(peticion.method).toBe("POST");
      expect(JSON.parse(String(peticion.body))).toEqual({ comentario: "Duplicada" });
    });

    it("reabrirIncidencia envía el motivo a /reabrir", async () => {
      await reabrirIncidencia(5, "Vuelve la fuga");

      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/incidencias/5/reabrir");
      expect(JSON.parse(String(peticion.body))).toEqual({ comentario: "Vuelve la fuga" });
    });

    it("useDescartarIncidencia refresca incidencias y equipos (RN-11)", async () => {
      let descartada = false;
      let estadoEquipo: Equipo["estado"] = "AVERIADO";
      fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
        if (peticion?.method === "POST") {
          descartada = true;
          estadoEquipo = "OPERATIVO";
          return respuestaJson({ ...FUGA, estado: "DESCARTADA" });
        }
        if (url.startsWith("/api/equipos"))
          return respuestaJson(pagina([{ ...BOMBA, estado: estadoEquipo }]));
        return respuestaJson(pagina([{ ...FUGA, estado: descartada ? "DESCARTADA" : "ABIERTA" }]));
      });
      const { result } = renderHook(
        () => ({
          incidencias: useIncidencias(),
          equipos: useEquipos(),
          descartar: useDescartarIncidencia(),
        }),
        { wrapper: conCliente() },
      );
      await waitFor(() =>
        expect(result.current.incidencias.data?.contenido[0]?.estado).toBe("ABIERTA"),
      );
      await waitFor(() =>
        expect(result.current.equipos.data?.contenido[0]?.estado).toBe("AVERIADO"),
      );

      act(() => result.current.descartar.mutate({ id: 5, comentario: "Duplicada" }));

      await waitFor(() =>
        expect(result.current.incidencias.data?.contenido[0]?.estado).toBe("DESCARTADA"),
      );
      await waitFor(() =>
        expect(result.current.equipos.data?.contenido[0]?.estado).toBe("OPERATIVO"),
      );
    });

    it("useReabrirIncidencia deja a disposición el error de una descartada (RN-17)", async () => {
      fetchMock.mockImplementation(async () =>
        respuestaJson({ codigo: "RN-17", detail: "Las descartadas no se reabren." }, 409),
      );
      const { result } = renderHook(() => useReabrirIncidencia(), { wrapper: conCliente() });

      act(() => result.current.mutate({ id: 5, comentario: "Vuelve" }));

      await waitFor(() => expect(result.current.isError).toBe(true));
      expect(result.current.error).toMatchObject({ estado: 409, codigo: "RN-17" });
    });

    it("useCambiarPrioridadIncidencia envía la prioridad elegida", async () => {
      const { result } = renderHook(() => useCambiarPrioridadIncidencia(), {
        wrapper: conCliente(),
      });

      act(() => result.current.mutate({ id: 5, prioridad: "CRITICA" }));

      await waitFor(() => expect(result.current.isSuccess).toBe(true));
      const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/incidencias/5/prioridad");
      expect(JSON.parse(String(peticion.body))).toEqual({ prioridad: "CRITICA" });
    });
  });
});
