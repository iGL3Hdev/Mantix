import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DetalleEquipo } from "@/modules/equipos/components/DetalleEquipo";
import type { Equipo } from "@/modules/equipos/types";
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
const CINTA: Equipo = {
  id: 9,
  codigo: "CIN-001",
  nombre: "Cinta transportadora",
  fabricante: null,
  modelo: null,
  numeroSerie: null,
  ubicacion: { id: 2, nombre: "Planta 1 – Zona B" },
  estado: "BAJA",
  fechaAlta: "2026-10-20",
};
const HISTORIAL: EntradaHistorial[] = [
  {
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
  },
  {
    id: 2,
    tipoEntidad: "EQUIPO",
    entidadId: 7,
    accion: "CAMBIO_ESTADO",
    valorAnterior: "OPERATIVO",
    valorNuevo: "AVERIADO",
    origenId: 5,
    usuario: { id: 2, nombre: "Ana Ruiz" },
    fecha: "2026-10-19T08:30:00Z",
    comentario: "Fallo de rodamiento",
  },
];

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

function pintar(equipoId = 7) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <DetalleEquipo equipoId={equipoId} />
    </QueryClientProvider>,
  );
}

// El valor que acompaña a un término de la ficha: <dt>Fabricante</dt><dd>Grundfos</dd>
function valorDe(termino: string) {
  return screen.getByText(termino).nextElementSibling?.textContent;
}

describe("DetalleEquipo", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      if (url === "/api/equipos/7/historial") return respuestaJson(HISTORIAL);
      if (url === "/api/equipos/7") return respuestaJson(BOMBA);
      if (url === "/api/equipos/9/historial") return respuestaJson([]);
      if (url === "/api/equipos/9") return respuestaJson(CINTA);
      return respuestaJson({ codigo: "NO_ENCONTRADO", detail: "No existe" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llega el equipo", () => {
    pintar();

    expect(screen.getByText("Cargando equipo…")).toBeTruthy();
  });

  it("muestra la ficha del equipo", async () => {
    pintar();

    expect(await screen.findByRole("heading", { name: "Bomba de agua principal" })).toBeTruthy();
    expect(valorDe("Código")).toBe("BOM-001");
    expect(valorDe("Estado")).toBe("Operativo");
    expect(valorDe("Ubicación")).toBe("Planta 1 – Zona A");
    expect(valorDe("Fabricante")).toBe("Grundfos");
    expect(valorDe("Modelo")).toBe("CR 10");
    expect(valorDe("Número de serie")).toBe("A1234");
    expect(valorDe("Fecha de alta")).toBe("18/10/2026");
  });

  it("pone un guion donde falta un dato", async () => {
    pintar(9);

    await screen.findByRole("heading", { name: "Cinta transportadora" });
    expect(valorDe("Estado")).toBe("Baja");
    expect(valorDe("Fabricante")).toBe("—");
    expect(valorDe("Modelo")).toBe("—");
    expect(valorDe("Número de serie")).toBe("—");
  });

  it("muestra el historial con fecha, usuario, cambio y comentario", async () => {
    pintar();

    const lista = await screen.findByRole("list", { name: "Historial" });
    const entradas = await within(lista).findAllByRole("listitem");
    expect(entradas).toHaveLength(2);
    expect(entradas[0]?.textContent).toContain("18/10/2026, 14:00");
    expect(entradas[0]?.textContent).toContain("Luis Gómez");
    expect(entradas[0]?.textContent).toContain("Alta");
    expect(entradas[1]?.textContent).toContain("Ana Ruiz");
    expect(entradas[1]?.textContent).toContain("Estado: Operativo → Averiado");
    expect(entradas[1]?.textContent).toContain("Fallo de rodamiento");
  });

  it("avisa si el equipo no se puede cargar", async () => {
    pintar(99);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se ha podido cargar el equipo",
    );
  });
});
