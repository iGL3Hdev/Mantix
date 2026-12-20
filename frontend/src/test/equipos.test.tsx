import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  crearEquipo,
  actualizarEquipo,
  darDeBajaEquipo,
  listarEquipos,
  listarTodosLosEquipos,
  listarHistorialEquipo,
  obtenerEquipo,
  reactivarEquipo,
} from "@/modules/equipos/api";
import {
  useCrearEquipo,
  useActualizarEquipo,
  useDarDeBajaEquipo,
  useEquipo,
  useEquipos,
  useHistorialEquipo,
  useReactivarEquipo,
  useTodosLosEquipos,
} from "@/modules/equipos/hooks";
import { pagina } from "@/test/paginas";
import type { Equipo, FiltrosEquipos, NuevoEquipo } from "@/modules/equipos/types";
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
  valorAnterior: null,
  valorNuevo: "OPERATIVO",
  origenId: null,
  usuario: { id: 1, nombre: "Luis Gómez" },
  fecha: "2026-10-18T12:00:00Z",
  comentario: null,
};
const BAJA: Equipo = {
  ...BOMBA,
  estado: "BAJA",
};

const NUEVO: NuevoEquipo = {
  codigo: "ETI-001",
  nombre: "Etiquetadora",
  ubicacionId: 1,
  fabricante: "Krones",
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

describe("módulo de equipos", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      respuestaJson(url.startsWith("/api/equipos/") ? BOMBA : pagina([BOMBA, PRENSA])),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarEquipos sin filtros pide /api/equipos a secas", async () => {
    const equipos = await listarEquipos();

    expect(equipos.contenido).toEqual([BOMBA, PRENSA]);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/equipos");
  });

  it("listarEquipos manda los filtros como parámetros", async () => {
    await listarEquipos({ estado: "AVERIADO", ubicacionId: 2, q: "prensa" });

    const parametros = urlPedida(0).searchParams;
    expect(parametros.get("estado")).toBe("AVERIADO");
    expect(parametros.get("ubicacionId")).toBe("2");
    expect(parametros.get("q")).toBe("prensa");
  });

  it("listarEquipos manda la página, el tamaño y el orden", async () => {
    await listarEquipos({ page: 2, size: 10, sort: "nombre,desc" });

    const parametros = urlPedida(0).searchParams;
    expect(parametros.get("page")).toBe("2");
    expect(parametros.get("size")).toBe("10");
    expect(parametros.get("sort")).toBe("nombre,desc");
  });

  it("listarTodosLosEquipos pide el tamaño máximo y devuelve solo la lista", async () => {
    const equipos = await listarTodosLosEquipos();

    expect(equipos).toEqual([BOMBA, PRENSA]);
    expect(urlPedida(0).searchParams.get("size")).toBe("100");
  });

  it("useTodosLosEquipos devuelve la lista sin paginar", async () => {
    const { result } = renderHook(() => useTodosLosEquipos(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual([BOMBA, PRENSA]));
  });

  it("obtenerEquipo pide el equipo por su id", async () => {
    const equipo = await obtenerEquipo(7);

    expect(equipo).toEqual(BOMBA);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/equipos/7");
  });

  it("useEquipos devuelve la lista cuando llega", async () => {
    const { result } = renderHook(() => useEquipos(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data?.contenido).toEqual([BOMBA, PRENSA]));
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

  it("listarHistorialEquipo pide el historial del equipo", async () => {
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

  it("darDeBajaEquipo envía un POST a /baja con el motivo", async () => {
    fetchMock.mockImplementation(async () => respuestaJson(BAJA));

    const equipo = await darDeBajaEquipo(7, "Equipo retirado de la línea");

    expect(equipo.estado).toBe("BAJA");
    const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
    expect(url).toBe("/api/equipos/7/baja");
    expect(peticion.method).toBe("POST");
    expect(JSON.parse(String(peticion.body))).toEqual({
      comentario: "Equipo retirado de la línea",
    });
  });

  it("reactivarEquipo envía un POST a /reactivar con el motivo", async () => {
    fetchMock.mockImplementation(async () => respuestaJson(BOMBA));

    await reactivarEquipo(7, "Vuelve a la línea");

    const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
    expect(url).toBe("/api/equipos/7/reactivar");
    expect(peticion.method).toBe("POST");
    expect(JSON.parse(String(peticion.body))).toEqual({ comentario: "Vuelve a la línea" });
  });

  it("useDarDeBajaEquipo refresca el equipo cuando termina", async () => {
    let estado = "OPERATIVO";
    fetchMock.mockImplementation(async (_url: string, peticion?: RequestInit) => {
      if (peticion?.method === "POST") estado = "BAJA";
      return respuestaJson({ ...BOMBA, estado });
    });
    const { result } = renderHook(() => ({ equipo: useEquipo(7), baja: useDarDeBajaEquipo() }), {
      wrapper: conCliente(),
    });
    await waitFor(() => expect(result.current.equipo.data?.estado).toBe("OPERATIVO"));

    act(() => result.current.baja.mutate({ id: 7, comentario: "Retirado" }));

    await waitFor(() => expect(result.current.equipo.data?.estado).toBe("BAJA"));
  });

  it("useDarDeBajaEquipo deja el error de la API a disposición de la pantalla", async () => {
    fetchMock.mockImplementation(async () =>
      respuestaJson({ codigo: "RN-12", detail: "El equipo tiene incidencias sin cerrar." }, 409),
    );
    const { result } = renderHook(() => useDarDeBajaEquipo(), { wrapper: conCliente() });

    act(() => result.current.mutate({ id: 7, comentario: "Retirado" }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ estado: 409, codigo: "RN-12" });
  });

  it("useReactivarEquipo envía la reactivación y termina con éxito", async () => {
    fetchMock.mockImplementation(async () => respuestaJson(BOMBA));
    const { result } = renderHook(() => useReactivarEquipo(), { wrapper: conCliente() });

    act(() => result.current.mutate({ id: 7, comentario: "Vuelve a la línea" }));

    await waitFor(() => expect(result.current.isSuccess).toBe(true));
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/equipos/7/reactivar");
  });

  it("crearEquipo envía un POST a /api/equipos con los datos", async () => {
    fetchMock.mockImplementation(async () =>
      respuestaJson({ ...BOMBA, id: 11, codigo: "ETI-001", nombre: "Etiquetadora" }, 201),
    );

    const equipo = await crearEquipo(NUEVO);

    expect(equipo.id).toBe(11);
    const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
    expect(url).toBe("/api/equipos");
    expect(peticion.method).toBe("POST");
    expect(JSON.parse(String(peticion.body))).toEqual(NUEVO);
  });

  it("useCrearEquipo refresca el listado cuando termina", async () => {
    const guardados = [BOMBA];
    fetchMock.mockImplementation(async (_url: string, peticion?: RequestInit) => {
      if (peticion?.method === "POST") {
        guardados.push(PRENSA);
        return respuestaJson(PRENSA, 201);
      }
      return respuestaJson(guardados);
    });
    const { result } = renderHook(() => ({ lista: useEquipos(), crear: useCrearEquipo() }), {
      wrapper: conCliente(),
    });
    await waitFor(() => expect(result.current.lista.data).toHaveLength(1));

    act(() => result.current.crear.mutate(NUEVO));

    await waitFor(() => expect(result.current.lista.data).toHaveLength(2));
  });

  it("useCrearEquipo deja a disposición el error de código duplicado", async () => {
    fetchMock.mockImplementation(async () =>
      respuestaJson({ codigo: "RN-09", detail: "Ya existe un equipo con ese código." }, 409),
    );
    const { result } = renderHook(() => useCrearEquipo(), { wrapper: conCliente() });

    act(() => result.current.mutate(NUEVO));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ estado: 409, codigo: "RN-09" });
  });

  it("actualizarEquipo envía un PUT a /api/equipos/{id} con los datos", async () => {
    fetchMock.mockImplementation(async () => respuestaJson({ ...BOMBA, nombre: "Bomba nueva" }));

    const equipo = await actualizarEquipo(7, { nombre: "Bomba nueva", ubicacionId: 2 });

    expect(equipo.nombre).toBe("Bomba nueva");
    const [url, peticion] = fetchMock.mock.lastCall as [string, RequestInit];
    expect(url).toBe("/api/equipos/7");
    expect(peticion.method).toBe("PUT");
    expect(JSON.parse(String(peticion.body))).toEqual({ nombre: "Bomba nueva", ubicacionId: 2 });
  });

  it("useActualizarEquipo refresca el listado cuando termina", async () => {
    let nombre = BOMBA.nombre;
    fetchMock.mockImplementation(async (_url: string, peticion?: RequestInit) => {
      if (peticion?.method === "PUT") {
        nombre = "Bomba nueva";
        return respuestaJson({ ...BOMBA, nombre });
      }
      return respuestaJson(pagina([{ ...BOMBA, nombre }]));
    });
    const { result } = renderHook(() => ({ lista: useEquipos(), editar: useActualizarEquipo() }), {
      wrapper: conCliente(),
    });
    await waitFor(() => expect(result.current.lista.data?.contenido[0]?.nombre).toBe(BOMBA.nombre));

    act(() =>
      result.current.editar.mutate({ id: 7, datos: { nombre: "Bomba nueva", ubicacionId: 2 } }),
    );

    await waitFor(() =>
      expect(result.current.lista.data?.contenido[0]?.nombre).toBe("Bomba nueva"),
    );
  });

  it("useActualizarEquipo deja a disposición el error de equipo de baja", async () => {
    fetchMock.mockImplementation(async () =>
      respuestaJson({ codigo: "RN-14", detail: "Un equipo de baja no se puede editar." }, 409),
    );
    const { result } = renderHook(() => useActualizarEquipo(), { wrapper: conCliente() });

    act(() => result.current.mutate({ id: 7, datos: { nombre: "X", ubicacionId: 2 } }));

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error).toMatchObject({ estado: 409, codigo: "RN-14" });
  });
});
