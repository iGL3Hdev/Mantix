import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { EntradaHistorial } from "@/modules/historial/types";
import { DetalleOrden } from "@/modules/ordenes/components/DetalleOrden";
import type { Orden } from "@/modules/ordenes/types";

const ASIGNADA: Orden = {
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
const PENDIENTE: Orden = {
  ...ASIGNADA,
  id: 13,
  estado: "PENDIENTE",
  tecnico: null,
};
const RESUELTA: Orden = {
  ...ASIGNADA,
  id: 14,
  estado: "RESUELTA",
  resolucion: "Sello cambiado y probado.",
  fechaInicio: "2026-10-18T11:00:00Z",
  fechaFin: "2026-10-18T14:30:00Z",
};
const HISTORIAL: EntradaHistorial[] = [
  {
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
  },
  {
    id: 2,
    tipoEntidad: "ORDEN",
    entidadId: 12,
    accion: "CAMBIO_ESTADO",
    valorAnterior: "PENDIENTE",
    valorNuevo: "ASIGNADA",
    origenId: null,
    usuario: { id: 1, nombre: "Luis Gómez" },
    fecha: "2026-10-18T10:05:00Z",
    comentario: null,
  },
];

const fetchMock = vi.fn();
const ORDENES: Record<number, Orden> = { 12: ASIGNADA, 13: PENDIENTE, 14: RESUELTA };

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

function pintar(ordenId = 12) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <DetalleOrden ordenId={ordenId} />
    </QueryClientProvider>,
  );
}

// El valor que acompaña a un término de la ficha: <dt>Estado</dt><dd>Asignada</dd>
function valorDe(termino: string) {
  return screen.getByText(termino).nextElementSibling?.textContent;
}

describe("DetalleOrden", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      const historial = /^\/api\/ordenes\/(\d+)\/historial$/.exec(url);
      if (historial) return respuestaJson(historial[1] === "12" ? HISTORIAL : []);
      const ficha = /^\/api\/ordenes\/(\d+)$/.exec(url);
      const orden = ficha ? ORDENES[Number(ficha[1])] : undefined;
      if (orden) return respuestaJson(orden);
      return respuestaJson({ codigo: "NO_ENCONTRADO", detail: "No existe" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llega la orden", () => {
    pintar();

    expect(screen.getByText("Cargando orden…")).toBeTruthy();
  });

  it("muestra el número de orden y sus datos", async () => {
    pintar();

    expect(await screen.findByRole("heading", { name: "Orden 12", level: 1 })).toBeTruthy();
    expect(valorDe("Incidencia")).toBe("Fuga en el sello");
    expect(valorDe("Equipo")).toBe("BOM-001 · Bomba de agua principal");
    expect(valorDe("Estado")).toBe("Asignada");
    expect(valorDe("Técnico")).toBe("Ana Ruiz");
    expect(valorDe("Creada por")).toBe("Luis Gómez");
    expect(valorDe("Creación")).toBe("18/10/2026, 12:00");
    expect(valorDe("Inicio")).toBe("—");
    expect(valorDe("Fin")).toBe("—");
    expect(valorDe("Descripción")).toBe("Cambiar el sello del eje.");
    expect(valorDe("Resolución")).toBe("—");
  });

  it("dice «Sin asignar» cuando la orden no tiene técnico", async () => {
    pintar(13);
    await screen.findByRole("heading", { name: "Orden 13" });

    expect(valorDe("Técnico")).toBe("Sin asignar");
  });

  it("muestra las fechas de inicio y fin y la resolución de una orden resuelta", async () => {
    pintar(14);
    await screen.findByRole("heading", { name: "Orden 14" });

    expect(valorDe("Estado")).toBe("Resuelta");
    expect(valorDe("Inicio")).toBe("18/10/2026, 13:00");
    expect(valorDe("Fin")).toBe("18/10/2026, 16:30");
    expect(valorDe("Resolución")).toBe("Sello cambiado y probado.");
  });

  it("muestra el historial de la orden", async () => {
    pintar();

    const lista = await screen.findByRole("list", { name: "Historial" });

    const entradas = await within(lista).findAllByRole("listitem");
    expect(entradas).toHaveLength(2);
    expect(entradas[1]?.textContent).toContain("Estado: Pendiente → Asignada");
  });

  it("avisa si no se puede cargar la orden", async () => {
    pintar(99);

    expect((await screen.findByRole("alert")).textContent).toBe("No se ha podido cargar la orden.");
  });
});
