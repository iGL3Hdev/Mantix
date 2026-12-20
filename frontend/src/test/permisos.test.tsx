import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setUsuarioId } from "@/lib/usuario-actual";
import { useUsuarios } from "@/modules/usuarios/hooks";
import { usePermisos } from "@/modules/usuarios/permisos";
import type { Usuario } from "@/modules/usuarios/types";

const LUIS: Usuario = {
  id: 1,
  nombre: "Luis Gómez",
  email: "luis@mantix.test",
  perfil: "RESPONSABLE",
  activo: true,
};
const ANA: Usuario = {
  id: 2,
  nombre: "Ana Ruiz",
  email: "ana@mantix.test",
  perfil: "TECNICO",
  activo: true,
};
const PABLO: Usuario = {
  id: 3,
  nombre: "Pablo Serra",
  email: "pablo@mantix.test",
  perfil: "TECNICO",
  activo: true,
};

const fetchMock = vi.fn();

function conCliente() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Envoltorio({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
  };
}

// Devuelve los permisos y la lista de usuarios, para poder esperar a que ésta llegue.
function pintar() {
  return renderHook(() => ({ permisos: usePermisos(), lista: useUsuarios() }), {
    wrapper: conCliente(),
  });
}

describe("usePermisos", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify([LUIS, ANA, PABLO]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("si no se ha elegido usuario, no esconde nada", async () => {
    const { result } = pintar();
    await waitFor(() => expect(result.current.lista.data).toBeDefined());

    expect(result.current.permisos.puedeGestionar).toBe(true);
    expect(result.current.permisos.puedeEjecutar(2)).toBe(true);
    expect(result.current.permisos.puedeEjecutar(null)).toBe(true);
  });

  it("mientras llega la lista de usuarios, no ofrece nada", () => {
    setUsuarioId(2);
    fetchMock.mockImplementation(() => new Promise(() => {}));

    const { result } = pintar();

    expect(result.current.permisos.puedeGestionar).toBe(false);
    expect(result.current.permisos.puedeEjecutar(2)).toBe(false);
  });

  it("el responsable gestiona, pero no ejecuta las órdenes de nadie", async () => {
    setUsuarioId(1);
    const { result } = pintar();
    await waitFor(() => expect(result.current.lista.data).toBeDefined());

    expect(result.current.permisos.puedeGestionar).toBe(true);
    expect(result.current.permisos.puedeEjecutar(2)).toBe(false);
  });

  it("el técnico no gestiona y solo ejecuta las órdenes que tiene asignadas", async () => {
    setUsuarioId(2);
    const { result } = pintar();
    await waitFor(() => expect(result.current.lista.data).toBeDefined());

    expect(result.current.permisos.puedeGestionar).toBe(false);
    expect(result.current.permisos.puedeEjecutar(2)).toBe(true);
    expect(result.current.permisos.puedeEjecutar(3)).toBe(false);
    expect(result.current.permisos.puedeEjecutar(null)).toBe(false);
  });

  it("si el usuario guardado ya no existe, tampoco esconde nada", async () => {
    setUsuarioId(99);
    const { result } = pintar();
    await waitFor(() => expect(result.current.lista.data).toBeDefined());

    expect(result.current.permisos.puedeGestionar).toBe(true);
    expect(result.current.permisos.puedeEjecutar(2)).toBe(true);
  });
});
