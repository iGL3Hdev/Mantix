import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderHook, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setUsuarioId } from "@/lib/usuario-actual";
import { listarUsuarios } from "@/modules/usuarios/api";
import { useUsuarioActual, useUsuarios } from "@/modules/usuarios/hooks";
import type { Usuario } from "@/modules/usuarios/types";

const USUARIOS: Usuario[] = [
  { id: 1, nombre: "Luis Gómez", email: "luis@mantix.local", perfil: "RESPONSABLE", activo: true },
  { id: 2, nombre: "Ana Ruiz", email: "ana@mantix.local", perfil: "TECNICO", activo: true },
  { id: 4, nombre: "Marta Vidal", email: "marta@mantix.local", perfil: "TECNICO", activo: false },
];

const fetchMock = vi.fn();

function conCliente() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return function Envoltorio({ children }: { children: ReactNode }) {
    return <QueryClientProvider client={cliente}>{children}</QueryClientProvider>;
  };
}

describe("módulo de usuarios", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    // Una respuesta nueva en cada llamada: el cuerpo de un Response solo se puede leer una vez.
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify(USUARIOS), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("listarUsuarios pide /api/usuarios y devuelve la lista", async () => {
    const usuarios = await listarUsuarios();

    expect(usuarios).toEqual(USUARIOS);
    expect(fetchMock.mock.lastCall?.[0]).toBe("/api/usuarios");
  });

  it("useUsuarios devuelve los usuarios cuando llegan", async () => {
    const { result } = renderHook(() => useUsuarios(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current.data).toEqual(USUARIOS));
  });

  it("useUsuarioActual no devuelve nada mientras no se haya elegido usuario", async () => {
    const { result } = renderHook(() => ({ actual: useUsuarioActual(), lista: useUsuarios() }), {
      wrapper: conCliente(),
    });

    await waitFor(() => expect(result.current.lista.data).toBeDefined());
    expect(result.current.actual).toBeUndefined();
  });

  it("useUsuarioActual devuelve el usuario elegido cuando ha llegado la lista", async () => {
    setUsuarioId(2);

    const { result } = renderHook(() => useUsuarioActual(), { wrapper: conCliente() });

    await waitFor(() => expect(result.current?.nombre).toBe("Ana Ruiz"));
    expect(result.current?.perfil).toBe("TECNICO");
  });

  it("useUsuarioActual no devuelve nada si el usuario guardado ya no existe", async () => {
    setUsuarioId(99);

    const { result } = renderHook(() => ({ actual: useUsuarioActual(), lista: useUsuarios() }), {
      wrapper: conCliente(),
    });

    await waitFor(() => expect(result.current.lista.data).toBeDefined());
    expect(result.current.actual).toBeUndefined();
  });
});
