import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ApiError } from "@/lib/api-client";
import { DialogoTecnico } from "@/modules/ordenes/components/DialogoTecnico";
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
const MARTA: Usuario = {
  id: 4,
  nombre: "Marta Sanz",
  email: "marta@mantix.test",
  perfil: "TECNICO",
  activo: true,
};

const fetchMock = vi.fn();
const enviar = vi.fn();

function pintar(actual?: number) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <DialogoTecnico
        etiqueta="Asignar"
        titulo="Asignar técnico"
        descripcion="Elige quién hará el trabajo."
        etiquetaConfirmar="Confirmar asignación"
        actual={actual}
        enviar={enviar}
      />
    </QueryClientProvider>,
  );
}

async function abrir() {
  fireEvent.click(screen.getByRole("button", { name: "Asignar" }));
  return screen.findByRole("dialog", { name: "Asignar técnico" });
}

describe("DialogoTecnico", () => {
  beforeEach(() => {
    localStorage.clear();
    enviar.mockReset();
    enviar.mockResolvedValue(undefined);
    fetchMock.mockReset();
    fetchMock.mockImplementation(
      async () =>
        new Response(JSON.stringify([LUIS, ANA, PEDRO, MARTA]), {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("abre un diálogo con un selector de técnico", async () => {
    pintar();

    const dialogo = await abrir();

    expect(within(dialogo).getByRole("combobox", { name: "Técnico" })).toBeTruthy();
  });

  it("no deja confirmar hasta elegir un técnico", async () => {
    pintar();
    const dialogo = await abrir();
    await within(dialogo).findByRole("option", { name: "Ana Ruiz" });
    const confirmar = within(dialogo).getByRole("button", { name: "Confirmar asignación" });
    expect((confirmar as HTMLButtonElement).disabled).toBe(true);

    fireEvent.change(within(dialogo).getByRole("combobox", { name: "Técnico" }), {
      target: { value: "2" },
    });

    expect((confirmar as HTMLButtonElement).disabled).toBe(false);
  });

  it("ofrece solo a los técnicos activos", async () => {
    pintar();
    const dialogo = await abrir();

    expect(await within(dialogo).findByRole("option", { name: "Ana Ruiz" })).toBeTruthy();
    expect(within(dialogo).getByRole("option", { name: "Marta Sanz" })).toBeTruthy();
    expect(within(dialogo).queryByRole("option", { name: "Luis Gómez" })).toBeNull();
    expect(within(dialogo).queryByRole("option", { name: "Pedro Gil" })).toBeNull();
  });

  it("no ofrece al técnico actual", async () => {
    pintar(2);
    const dialogo = await abrir();

    expect(await within(dialogo).findByRole("option", { name: "Marta Sanz" })).toBeTruthy();
    expect(within(dialogo).queryByRole("option", { name: "Ana Ruiz" })).toBeNull();
  });

  it("envía el técnico elegido y cierra el diálogo", async () => {
    pintar();
    const dialogo = await abrir();
    await within(dialogo).findByRole("option", { name: "Marta Sanz" });
    fireEvent.change(within(dialogo).getByRole("combobox", { name: "Técnico" }), {
      target: { value: "4" },
    });

    fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar asignación" }));

    await waitFor(() => expect(enviar).toHaveBeenCalledWith(4));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("si la API rechaza el cambio, enseña el motivo y deja el diálogo abierto", async () => {
    enviar.mockRejectedValue(
      new ApiError(403, "RN-07", "Una orden solo se puede asignar a un técnico."),
    );
    pintar();
    const dialogo = await abrir();
    await within(dialogo).findByRole("option", { name: "Ana Ruiz" });
    fireEvent.change(within(dialogo).getByRole("combobox", { name: "Técnico" }), {
      target: { value: "2" },
    });

    fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar asignación" }));

    expect((await within(dialogo).findByRole("alert")).textContent).toContain(
      "Una orden solo se puede asignar a un técnico.",
    );
    expect(screen.getByRole("dialog")).toBeTruthy();
  });
});
