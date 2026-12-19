import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-client";
import { DialogoOrden } from "@/modules/ordenes/components/DialogoOrden";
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
const PEDRO: Usuario = {
  id: 3,
  nombre: "Pedro Gil",
  email: "pedro@mantix.test",
  perfil: "TECNICO",
  activo: false,
};

const fetchMock = vi.fn();
const enviar = vi.fn();

function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <DialogoOrden enviar={enviar} />
    </QueryClientProvider>,
  );
}

async function abrir() {
  fireEvent.click(screen.getByRole("button", { name: "Crear orden" }));
  return screen.findByRole("dialog", { name: "Crear orden de trabajo" });
}

describe("DialogoOrden", () => {
  beforeEach(() => {
    localStorage.clear();
    enviar.mockReset();
    enviar.mockResolvedValue(undefined);
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify([LUIS, ANA, PEDRO]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("abre un diálogo al pulsar «Crear orden»", async () => {
    pintar();

    const dialogo = await abrir();

    expect(within(dialogo).getByRole("textbox", { name: "Descripción" })).toBeTruthy();
    expect(within(dialogo).getByRole("combobox", { name: "Técnico" })).toBeTruthy();
  });

  it("no deja guardar sin descripción", async () => {
    pintar();
    const dialogo = await abrir();
    const guardar = within(dialogo).getByRole("button", { name: "Guardar orden" });
    expect((guardar as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(within(dialogo).getByRole("textbox", { name: "Descripción" }), {
      target: { value: "   " },
    });
    expect((guardar as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(within(dialogo).getByRole("textbox", { name: "Descripción" }), {
      target: { value: "Cambiar el sello" },
    });
    expect((guardar as HTMLButtonElement).disabled).toBe(false);
  });

  it("ofrece «Sin asignar» y solo a los técnicos activos", async () => {
    pintar();
    const dialogo = await abrir();

    expect(await within(dialogo).findByRole("option", { name: "Ana Ruiz" })).toBeTruthy();
    expect(within(dialogo).getByRole("option", { name: "Sin asignar" })).toBeTruthy();
    expect(within(dialogo).queryByRole("option", { name: "Luis Gómez" })).toBeNull();
    expect(within(dialogo).queryByRole("option", { name: "Pedro Gil" })).toBeNull();
  });

  it("envía la descripción sin espacios sobrantes y sin técnico", async () => {
    pintar();
    const dialogo = await abrir();
    fireEvent.change(within(dialogo).getByRole("textbox", { name: "Descripción" }), {
      target: { value: "  Cambiar el sello  " },
    });

    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar orden" }));

    await waitFor(() => expect(enviar).toHaveBeenCalledWith("Cambiar el sello", undefined));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("envía el técnico elegido", async () => {
    pintar();
    const dialogo = await abrir();
    await within(dialogo).findByRole("option", { name: "Ana Ruiz" });
    fireEvent.change(within(dialogo).getByRole("textbox", { name: "Descripción" }), {
      target: { value: "Cambiar el sello" },
    });
    fireEvent.change(within(dialogo).getByRole("combobox", { name: "Técnico" }), {
      target: { value: "2" },
    });

    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar orden" }));

    await waitFor(() => expect(enviar).toHaveBeenCalledWith("Cambiar el sello", 2));
  });

  it("si la API rechaza la orden, enseña el motivo y deja el diálogo abierto", async () => {
    enviar.mockRejectedValue(
      new ApiError(409, "RN-19", "Solo se puede crear una orden para una incidencia abierta."),
    );
    pintar();
    const dialogo = await abrir();
    fireEvent.change(within(dialogo).getByRole("textbox", { name: "Descripción" }), {
      target: { value: "Cambiar el sello" },
    });

    fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar orden" }));

    expect((await within(dialogo).findByRole("alert")).textContent).toContain(
      "Solo se puede crear una orden para una incidencia abierta.",
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
