import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ListaHistorial } from "@/modules/historial/components/ListaHistorial";
import type { EntradaHistorial } from "@/modules/historial/types";
import type { Usuario } from "@/modules/usuarios/types";

const ANA: Usuario = {
  id: 2,
  nombre: "Ana Ruiz",
  email: "ana@mantix.test",
  perfil: "TECNICO",
  activo: true,
};
const LUIS: Usuario = {
  id: 1,
  nombre: "Luis Gómez",
  email: "luis@mantix.test",
  perfil: "RESPONSABLE",
  activo: true,
};

function entrada(datos: Partial<EntradaHistorial>): EntradaHistorial {
  return {
    id: 1,
    tipoEntidad: "ORDEN",
    entidadId: 12,
    accion: "CAMBIO_TECNICO",
    valorAnterior: null,
    valorNuevo: null,
    origenId: null,
    usuario: { id: 1, nombre: "Luis Gómez" },
    fecha: "2026-10-18T10:00:00Z",
    comentario: null,
    ...datos,
  };
}

const fetchMock = vi.fn();

function pintar(entradas: EntradaHistorial[]) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <ListaHistorial entradas={entradas} />
    </QueryClientProvider>,
  );
}

describe("ListaHistorial", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify([LUIS, ANA]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("escribe el nombre de los técnicos en los cambios de técnico", async () => {
    pintar([
      entrada({ id: 1, valorAnterior: null, valorNuevo: "2" }),
      entrada({ id: 2, valorAnterior: "2", valorNuevo: "1" }),
    ]);

    const filas = screen.getAllByRole("listitem");
    await waitFor(() => expect(filas[0]?.textContent).toContain("Técnico: - → Ana Ruiz"));
    expect(filas[1]?.textContent).toContain("Técnico: Ana Ruiz → Luis Gómez");
  });

  it("si el técnico no está en la lista de usuarios, enseña su id", async () => {
    pintar([entrada({ valorAnterior: "99", valorNuevo: "2" })]);

    const fila = screen.getByRole("listitem");
    await waitFor(() => expect(fetchMock).toHaveBeenCalled());
    await waitFor(() => expect(fila.textContent).toContain("Técnico: Usuario 99 → Ana Ruiz"));
  });

  it("no pide los usuarios si no hay cambios de técnico", async () => {
    pintar([
      entrada({ id: 1, accion: "ALTA", valorNuevo: "PENDIENTE" }),
      entrada({
        id: 2,
        accion: "CAMBIO_ESTADO",
        valorAnterior: "PENDIENTE",
        valorNuevo: "ASIGNADA",
      }),
    ]);

    expect(await screen.findByText("Alta")).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
