import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { SelectorUsuario } from "@/components/SelectorUsuario";
import { getUsuarioId, setUsuarioId } from "@/lib/usuario-actual";
import type { Usuario } from "@/modules/usuarios/types";

const USUARIOS: Usuario[] = [
  { id: 1, nombre: "Luis Gómez", email: "luis@mantix.local", perfil: "RESPONSABLE", activo: true },
  { id: 2, nombre: "Ana Ruiz", email: "ana@mantix.local", perfil: "TECNICO", activo: true },
  { id: 4, nombre: "Marta Vidal", email: "marta@mantix.local", perfil: "TECNICO", activo: false },
];

const fetchMock = vi.fn();

function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <SelectorUsuario />
    </QueryClientProvider>,
  );
}

describe("SelectorUsuario", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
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

  it("ofrece solo los usuarios activos, con su perfil", async () => {
    pintar();

    expect(await screen.findByRole("option", { name: "Luis Gómez (Responsable)" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Ana Ruiz (Técnico)" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: /Marta Vidal/ })).toBeNull();
  });

  it("guarda el usuario que eliges", async () => {
    pintar();
    await screen.findByRole("option", { name: "Ana Ruiz (Técnico)" });

    fireEvent.change(screen.getByRole("combobox", { name: "Usuario" }), {
      target: { value: "2" },
    });

    expect(getUsuarioId()).toBe(2);
  });

  it("muestra seleccionado el usuario que ya estaba guardado", async () => {
    setUsuarioId(2);
    pintar();
    await screen.findByRole("option", { name: "Ana Ruiz (Técnico)" });

    const selector = screen.getByRole("combobox", { name: "Usuario" }) as HTMLSelectElement;
    expect(selector.value).toBe("2");
  });

  it("avisa si no se pueden cargar los usuarios", async () => {
    fetchMock.mockRejectedValue(new TypeError("Failed to fetch"));
    pintar();

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se han podido cargar los usuarios",
    );
  });
});
