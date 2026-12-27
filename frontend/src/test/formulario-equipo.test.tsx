import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FormularioEquipo } from "@/modules/equipos/components/FormularioEquipo";
import type { Equipo } from "@/modules/equipos/types";
import type { Ubicacion } from "@/modules/ubicaciones/types";

const UBICACIONES: Ubicacion[] = [
  { id: 1, nombre: "Planta 1 – Zona A", descripcion: "Línea de envasado" },
  { id: 2, nombre: "Planta 1 – Zona B", descripcion: null },
];
const CREADO: Equipo = {
  id: 11,
  codigo: "ETI-001",
  nombre: "Etiquetadora",
  fabricante: "Krones",
  modelo: null,
  numeroSerie: null,
  ubicacion: { id: 2, nombre: "Planta 1 – Zona B" },
  estado: "OPERATIVO",
  fechaAlta: "2026-12-07",
};

const fetchMock = vi.fn();
const onGuardado = vi.fn();
// Si no es null, la creación falla con esta respuesta de la API.
let rechazo: { estado: number; cuerpo: unknown } | null;

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

async function pintar(equipo?: Equipo) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <FormularioEquipo onGuardado={onGuardado} equipo={equipo} />
    </QueryClientProvider>,
  );
  await screen.findByRole("option", { name: "Planta 1 – Zona B" });
}

function escribir(campo: string, valor: string) {
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } });
}

function rellenarLoMinimo() {
  escribir("Código", "ETI-001");
  escribir("Nombre", "Etiquetadora");
  escribir("Ubicación", "2");
}

function enviar() {
  fireEvent.click(screen.getByRole("button", { name: "Crear equipo" }));
}

function peticionesPost() {
  return fetchMock.mock.calls.filter(([, peticion]) => peticion?.method === "POST");
}

function peticionesPut() {
  return fetchMock.mock.calls.filter(([, peticion]) => peticion?.method === "PUT");
}

describe("FormularioEquipo", () => {
  beforeEach(() => {
    localStorage.clear();
    rechazo = null;
    fetchMock.mockReset();
    onGuardado.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (peticion?.method === "POST" || peticion?.method === "PUT") {
        return rechazo !== null
          ? respuestaJson(rechazo.cuerpo, rechazo.estado)
          : respuestaJson(CREADO, 201);
      }
      return respuestaJson(url === "/api/ubicaciones" ? UBICACIONES : []);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tiene todos los campos y las ubicaciones de la API", async () => {
    await pintar();

    for (const campo of ["Código", "Nombre", "Fabricante", "Modelo", "Número de serie"]) {
      expect(screen.getByRole("textbox", { name: campo })).toBeTruthy();
    }
    expect(screen.getByRole("combobox", { name: "Ubicación" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "Planta 1 – Zona A" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Crear equipo" })).toBeTruthy();
  });

  it("no envía nada y marca los campos obligatorios si está vacío", async () => {
    await pintar();

    enviar();

    expect(await screen.findByText("El código es obligatorio")).toBeTruthy();
    expect(screen.getByText("El nombre es obligatorio")).toBeTruthy();
    expect(screen.getByText("Elige una ubicación", { selector: "p" })).toBeTruthy();
    expect(peticionesPost()).toHaveLength(0);
    expect(onGuardado).not.toHaveBeenCalled();
  });

  it("envía los datos limpios y avisa con el equipo creado", async () => {
    await pintar();
    rellenarLoMinimo();
    escribir("Código", "  ETI-001 ");
    escribir("Fabricante", " Krones ");

    enviar();

    await waitFor(() => expect(onGuardado).toHaveBeenCalledWith(CREADO));
    const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
    expect(url).toBe("/api/equipos");
    expect(JSON.parse(String(peticion.body))).toEqual({
      codigo: "ETI-001",
      nombre: "Etiquetadora",
      ubicacionId: 2,
      fabricante: "Krones",
    });
  });

  it("enseña en el campo del código que ya existe (RN-09)", async () => {
    rechazo = {
      estado: 409,
      cuerpo: { codigo: "RN-09", detail: "Ya existe un equipo con el código ETI-001." },
    };
    await pintar();
    rellenarLoMinimo();

    enviar();

    expect(await screen.findByText("Ya existe un equipo con el código ETI-001.")).toBeTruthy();
    expect(onGuardado).not.toHaveBeenCalled();
  });

  it("enseña en cada campo los errores de validación que devuelve el backend", async () => {
    rechazo = {
      estado: 400,
      cuerpo: {
        codigo: "VALIDACION",
        detail: "Hay datos no válidos.",
        errores: [{ campo: "nombre", mensaje: "El nombre no es válido." }],
      },
    };
    await pintar();
    rellenarLoMinimo();

    enviar();

    expect(await screen.findByText("El nombre no es válido.")).toBeTruthy();
    expect(onGuardado).not.toHaveBeenCalled();
  });

  it("avisa de cualquier otro error de la API", async () => {
    rechazo = {
      estado: 401,
      cuerpo: { codigo: "USUARIO_NO_IDENTIFICADO", detail: "No hay sesión iniciada." },
    };
    await pintar();
    rellenarLoMinimo();

    enviar();

    expect((await screen.findByRole("alert")).textContent).toContain("sesión ha caducado");
    expect(onGuardado).not.toHaveBeenCalled();
  });

  describe("al editar un equipo", () => {
    it("sale relleno y con el código bloqueado", async () => {
      await pintar(CREADO);

      const codigo = screen.getByLabelText("Código") as HTMLInputElement;
      expect(codigo.value).toBe("ETI-001");
      expect(codigo.disabled).toBe(true);
      expect((screen.getByLabelText("Nombre") as HTMLInputElement).value).toBe("Etiquetadora");
      expect((screen.getByLabelText("Fabricante") as HTMLInputElement).value).toBe("Krones");
      expect((screen.getByLabelText("Modelo") as HTMLInputElement).value).toBe("");
      expect((screen.getByLabelText("Ubicación") as HTMLSelectElement).value).toBe("2");
      expect(screen.getByRole("button", { name: "Guardar cambios" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Crear equipo" })).toBeNull();
    });

    it("envía un PUT sin el código y avisa con el equipo guardado", async () => {
      await pintar(CREADO);
      escribir("Nombre", "  Etiquetadora 2 ");

      fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

      await waitFor(() => expect(onGuardado).toHaveBeenCalledWith(CREADO));
      expect(peticionesPost()).toHaveLength(0);
      const [url, peticion] = peticionesPut()[0] as [string, RequestInit];
      expect(url).toBe("/api/equipos/11");
      expect(JSON.parse(String(peticion.body))).toEqual({
        nombre: "Etiquetadora 2",
        ubicacionId: 2,
        fabricante: "Krones",
      });
    });

    it("avisa si la API no deja editarlo (RN-14)", async () => {
      rechazo = {
        estado: 409,
        cuerpo: { codigo: "RN-14", detail: "Un equipo de baja no se puede editar." },
      };
      await pintar(CREADO);

      fireEvent.click(screen.getByRole("button", { name: "Guardar cambios" }));

      expect((await screen.findByRole("alert")).textContent).toContain("de baja");
      expect(onGuardado).not.toHaveBeenCalled();
    });
  });
});
