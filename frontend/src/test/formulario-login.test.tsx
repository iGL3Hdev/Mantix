import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { getUsuarioId, setUsuarioId } from "@/lib/usuario-actual";
import { FormularioLogin } from "@/modules/auth/components/FormularioLogin";

const fetchMock = vi.fn();

function json(estado: number, cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": estado >= 400 ? "application/problem+json" : "application/json" },
  });
}

function rellenar(email: string, password: string) {
  fireEvent.change(screen.getByLabelText("Correo"), { target: { value: email } });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: password } });
}

describe("FormularioLogin", () => {
  beforeEach(() => {
    setUsuarioId(null);
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("pide el correo y la contraseña", () => {
    render(<FormularioLogin alIniciar={() => {}} />);

    expect(screen.getByLabelText("Correo")).toBeTruthy();
    expect(screen.getByLabelText("Contraseña")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Iniciar sesión" })).toBeTruthy();
  });

  it("la contraseña no se ve mientras se escribe", () => {
    render(<FormularioLogin alIniciar={() => {}} />);

    expect(screen.getByLabelText("Contraseña").getAttribute("type")).toBe("password");
  });

  it("no envía nada si falta el correo o la contraseña", () => {
    render(<FormularioLogin alIniciar={() => {}} />);

    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(screen.getAllByRole("alert").length).toBeGreaterThan(0);
  });

  it("con credenciales correctas inicia sesión y avisa", async () => {
    fetchMock.mockResolvedValueOnce(
      json(200, {
        id: 2,
        nombre: "Ana Ruiz",
        email: "ana@mantix.local",
        perfil: "TECNICO",
        activo: true,
      }),
    );
    const alIniciar = vi.fn();
    render(<FormularioLogin alIniciar={alIniciar} />);

    rellenar("ana@mantix.local", "mantix-dev");
    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    await waitFor(() => expect(alIniciar).toHaveBeenCalledTimes(1));
    expect(getUsuarioId()).toBe(2);
  });

  it("con credenciales erróneas enseña el motivo y no avisa", async () => {
    fetchMock.mockResolvedValueOnce(
      json(401, { codigo: "USUARIO_NO_IDENTIFICADO", detail: "Correo o contraseña incorrectos." }),
    );
    const alIniciar = vi.fn();
    render(<FormularioLogin alIniciar={alIniciar} />);

    rellenar("ana@mantix.local", "mal");
    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    expect((await screen.findByRole("alert")).textContent).toContain(
      "Correo o contraseña incorrectos.",
    );
    expect(alIniciar).not.toHaveBeenCalled();
  });
});
