import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pagina } from "@/test/paginas";
import type { Equipo } from "@/modules/equipos/types";
import { FormularioIncidencia } from "@/modules/incidencias/components/FormularioIncidencia";
import type { IncidenciaDetalle } from "@/modules/incidencias/types";

const BOMBA: Equipo = {
  id: 7,
  codigo: "BOM-001",
  nombre: "Bomba de agua principal",
  fabricante: null,
  modelo: null,
  numeroSerie: null,
  ubicacion: { id: 1, nombre: "Planta 1 – Zona A" },
  estado: "OPERATIVO",
  fechaAlta: "2026-10-18",
};
const PRENSA: Equipo = { ...BOMBA, id: 8, codigo: "PRE-002", nombre: "Prensa", estado: "AVERIADO" };
const CINTA: Equipo = { ...BOMBA, id: 9, codigo: "CIN-001", nombre: "Cinta", estado: "BAJA" };
const CREADA: IncidenciaDetalle = {
  id: 5,
  equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" },
  titulo: "Fuga en el sello",
  descripcion: "Gotea agua por el eje.",
  prioridad: "CRITICA",
  estado: "ABIERTA",
  reportadaPor: { id: 2, nombre: "Ana Ruiz" },
  fechaApertura: "2026-10-18T09:30:00Z",
  fechaCierre: null,
  ordenActivaId: null,
  ordenes: [],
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

async function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <FormularioIncidencia onGuardado={onGuardado} />
    </QueryClientProvider>,
  );
  await screen.findByRole("option", { name: "PRE-002 · Prensa" });
}

function escribir(campo: string, valor: string) {
  fireEvent.change(screen.getByLabelText(campo), { target: { value: valor } });
}

function rellenarLoMinimo() {
  escribir("Equipo", "7");
  escribir("Título", "Fuga en el sello");
  escribir("Descripción", "Gotea agua por el eje.");
  escribir("Prioridad", "CRITICA");
}

function enviar() {
  fireEvent.click(screen.getByRole("button", { name: "Abrir incidencia" }));
}

function peticionesPost() {
  return fetchMock.mock.calls.filter(([, peticion]) => peticion?.method === "POST");
}

describe("FormularioIncidencia", () => {
  beforeEach(() => {
    localStorage.clear();
    rechazo = null;
    fetchMock.mockReset();
    onGuardado.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (peticion?.method === "POST") {
        return rechazo !== null
          ? respuestaJson(rechazo.cuerpo, rechazo.estado)
          : respuestaJson(CREADA, 201);
      }
      return respuestaJson(url.startsWith("/api/equipos") ? pagina([BOMBA, PRENSA, CINTA]) : []);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("tiene todos los campos", async () => {
    await pintar();

    expect(screen.getByRole("combobox", { name: "Equipo" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Título" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Descripción" })).toBeTruthy();
    expect(screen.getByRole("combobox", { name: "Prioridad" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Abrir incidencia" })).toBeTruthy();
  });

  it("ofrece los equipos de la API, salvo los que están de baja (RN-14)", async () => {
    await pintar();

    expect(screen.getByRole("option", { name: "BOM-001 · Bomba de agua principal" })).toBeTruthy();
    expect(screen.getByRole("option", { name: "PRE-002 · Prensa" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "CIN-001 · Cinta" })).toBeNull();
  });

  it("ofrece las cuatro prioridades", async () => {
    await pintar();

    for (const prioridad of ["Baja", "Media", "Alta", "Crítica"]) {
      expect(screen.getByRole("option", { name: prioridad })).toBeTruthy();
    }
  });

  it("no envía nada y marca los campos obligatorios si está vacío", async () => {
    await pintar();

    enviar();

    expect(await screen.findByText("Elige un equipo", { selector: "p" })).toBeTruthy();
    expect(screen.getByText("El título es obligatorio")).toBeTruthy();
    expect(screen.getByText("La descripción es obligatoria")).toBeTruthy();
    expect(screen.getByText("Elige una prioridad", { selector: "p" })).toBeTruthy();
    expect(peticionesPost()).toHaveLength(0);
    expect(onGuardado).not.toHaveBeenCalled();
  });

  it("envía los datos limpios y avisa con la incidencia creada", async () => {
    await pintar();
    rellenarLoMinimo();
    escribir("Título", "  Fuga en el sello ");

    enviar();

    await waitFor(() => expect(onGuardado).toHaveBeenCalledWith(CREADA));
    const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
    expect(url).toBe("/api/incidencias");
    expect(JSON.parse(String(peticion.body))).toEqual({
      equipoId: 7,
      titulo: "Fuga en el sello",
      descripcion: "Gotea agua por el eje.",
      prioridad: "CRITICA",
    });
  });

  it("enseña en cada campo los errores de validación que devuelve el backend", async () => {
    rechazo = {
      estado: 400,
      cuerpo: {
        codigo: "VALIDACION",
        detail: "Hay datos no válidos.",
        errores: [{ campo: "titulo", mensaje: "El título no es válido." }],
      },
    };
    await pintar();
    rellenarLoMinimo();

    enviar();

    expect(await screen.findByText("El título no es válido.")).toBeTruthy();
    expect(onGuardado).not.toHaveBeenCalled();
  });

  it("avisa de cualquier otro error de la API, como un equipo de baja (RN-14)", async () => {
    rechazo = {
      estado: 409,
      cuerpo: { codigo: "RN-14", detail: "Un equipo de baja no admite incidencias." },
    };
    await pintar();
    rellenarLoMinimo();

    enviar();

    expect((await screen.findByRole("alert")).textContent).toContain("de baja");
    expect(onGuardado).not.toHaveBeenCalled();
  });
});
