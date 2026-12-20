import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { render, screen, fireEvent } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { pagina } from "@/test/paginas";

const INCIDENCIA = {
  id: 5,
  equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" },
  titulo: "Fuga en el sello",
  descripcion: "Gotea agua por el eje.",
  prioridad: "ALTA",
  estado: "EN_CURSO",
  reportadaPor: { id: 2, nombre: "Ana Ruiz" },
  fechaApertura: "2026-10-18T09:30:00Z",
  fechaCierre: null,
  ordenActivaId: 12,
};

const EQUIPO = {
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

const fetchMock = vi.fn();

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

async function pintarEn(ruta: string) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient({ defaultOptions: { queries: { retry: false } } }) },
    history: createMemoryHistory({ initialEntries: [ruta] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

describe("Incidencias en la aplicación", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (peticion?.method === "POST") return respuestaJson({ ...INCIDENCIA, ordenes: [] }, 201);
      if (url === "/api/incidencias/5/historial") return respuestaJson([]);
      if (url === "/api/incidencias/5") return respuestaJson({ ...INCIDENCIA, ordenes: [] });
      if (url.startsWith("/api/incidencias")) return respuestaJson(pagina([INCIDENCIA]));
      if (url.startsWith("/api/equipos")) return respuestaJson(pagina([EQUIPO]));
      return respuestaJson([]);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("/app/incidencias muestra el listado dentro del layout", async () => {
    await pintarEn("/app/incidencias");

    expect(screen.getByRole("heading", { name: "Incidencias" })).toBeTruthy();
    expect(await screen.findByRole("row", { name: /Fuga en el sello/ })).toBeTruthy();
  });

  it("el listado enlaza a la ficha de cada incidencia", async () => {
    await pintarEn("/app/incidencias");

    const enlace = await screen.findByRole("link", { name: "Fuga en el sello" });

    expect(enlace.getAttribute("href")).toBe("/app/incidencias/5");
  });

  it("/app/incidencias/5 muestra la ficha dentro del layout, con un enlace para volver", async () => {
    await pintarEn("/app/incidencias/5");

    expect(await screen.findByRole("heading", { name: "Fuga en el sello" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Volver a incidencias" }).getAttribute("href")).toBe(
      "/app/incidencias",
    );
  });

  it("avisa cuando el id de la ruta no es válido", async () => {
    await pintarEn("/app/incidencias/abc");

    expect((await screen.findByRole("alert")).textContent).toBe("La incidencia no existe.");
  });

  it("/app/incidencias/nueva es su propia página y no se confunde con una incidencia", async () => {
    await pintarEn("/app/incidencias/nueva");

    expect(await screen.findByRole("heading", { name: "Nueva incidencia" })).toBeTruthy();
    expect(screen.getByRole("textbox", { name: "Título" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Volver a incidencias" }).getAttribute("href")).toBe(
      "/app/incidencias",
    );
  });

  it("el listado tiene un botón que lleva al alta", async () => {
    await pintarEn("/app/incidencias");

    const enlace = await screen.findByRole("link", { name: "Nueva incidencia" });

    expect(enlace.getAttribute("href")).toBe("/app/incidencias/nueva");
  });

  it("al guardar, lleva a la ficha de la incidencia creada", async () => {
    const router = await pintarEn("/app/incidencias/nueva");
    await screen.findByRole("option", { name: "BOM-001 · Bomba de agua principal" });
    fireEvent.change(screen.getByLabelText("Equipo"), { target: { value: "7" } });
    fireEvent.change(screen.getByLabelText("Título"), { target: { value: "Fuga en el sello" } });
    fireEvent.change(screen.getByLabelText("Descripción"), {
      target: { value: "Gotea agua por el eje." },
    });
    fireEvent.change(screen.getByLabelText("Prioridad"), { target: { value: "ALTA" } });

    fireEvent.click(screen.getByRole("button", { name: "Abrir incidencia" }));

    expect(await screen.findByRole("heading", { name: "Fuga en el sello" })).toBeTruthy();
    expect(router.state.location.pathname).toBe("/app/incidencias/5");
  });
});
