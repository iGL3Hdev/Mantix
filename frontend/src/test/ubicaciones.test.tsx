import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { listarUbicaciones } from "@/modules/ubicaciones/api";
import { useUbicaciones } from "@/modules/ubicaciones/hooks";
import type { Ubicacion } from "@/modules/ubicaciones/types";

const UBICACIONES: Ubicacion[] = [
  { id: 1, nombre: "Planta 1 – Zona A", descripcion: "Línea de envasado" },
  { id: 2, nombre: "Planta 1 – Zona B", descripcion: null },
];

const fetchMock = vi.fn();

function conCliente() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Envoltorio({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
  };
}

describe("módulo de ubicaciones", () => {
  beforeEach(() => {
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify(UBICACIONES), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarUbicaciones pide /api/ubicaciones y devuelve la lista", async () => {
    const ubicaciones = await listarUbicaciones();

    expect(ubicaciones).toEqual(UBICACIONES);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/ubicaciones");
  });

  it("useUbicaciones devuelve las ubicaciones cuando llegan", async () => {
    const { result } = renderHook(() => useUbicaciones(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual(UBICACIONES));
  });
});
