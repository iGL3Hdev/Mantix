import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { MenuUsuario } from "@/components/MenuUsuario";
import { getUsuarioId, setUsuarioId } from "@/lib/usuario-actual";
import type { Usuario } from "@/modules/usuarios/types";

const USUARIOS: Usuario[] = [
  { id: 1, nombre: "Luis Gómez", email: "luis@mantix.local", perfil: "RESPONSABLE", activo: true },
  { id: 2, nombre: "Ana Ruiz", email: "ana@mantix.local", perfil: "TECNICO", activo: true },
];

const fetchMock = vi.fn();

function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <MenuUsuario />
    </QueryClientProvider>,
  );
}

describe("MenuUsuario", () => {
  beforeEach(() => {
    setUsuarioId(null);
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      url === "/api/auth/logout"
        ? new Response(null, { status: 204 })
        : new Response(JSON.stringify(USUARIOS), {
            status: 200,
            headers: { "content-type": "application/json" },
          }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("muestra el nombre y el perfil de quien ha iniciado sesión", async () => {
    setUsuarioId(2);
    pintar();

    expect(await screen.findByText("Ana Ruiz")).toBeTruthy();
    expect(screen.getByText("Técnico")).toBeTruthy();
  });

  it("al cerrar sesión avisa al servidor y deja la aplicación sin usuario", async () => {
    setUsuarioId(2);
    pintar();
    await screen.findByText("Ana Ruiz");

    fireEvent.click(screen.getByRole("button", { name: "Cerrar sesión" }));

    await waitFor(() => expect(getUsuarioId()).toBeNull());
    const llamadas = fetchMock.mock.calls.map(([url, init]) => [url, (init as RequestInit).method]);
    expect(llamadas).toContainEqual(["/api/auth/logout", "POST"]);
  });
});
