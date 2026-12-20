import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { routeTree } from "@/routeTree.gen";
import { pagina } from "@/test/paginas";

const ORDEN = {
  id: 12,
  incidencia: { id: 5, titulo: "Fuga en el sello" },
  equipo: { id: 7, codigo: "BOM-001", nombre: "Bomba de agua principal" },
  descripcion: "Cambiar el sello del eje.",
  resolucion: null,
  estado: "ASIGNADA",
  creadaPor: { id: 1, nombre: "Luis Gómez" },
  tecnico: { id: 2, nombre: "Ana Ruiz" },
  fechaCreacion: "2026-10-18T10:00:00Z",
  fechaInicio: null,
  fechaFin: null,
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

describe("Órdenes en la aplicación", () => {
  beforeEach(() => {
    localStorage.clear();
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) => {
      if (url === "/api/ordenes/12/historial") return respuestaJson([]);
      if (url === "/api/ordenes/12") return respuestaJson(ORDEN);
      if (url.startsWith("/api/ordenes")) return respuestaJson(pagina([ORDEN]));
      return respuestaJson([]);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("/app/ordenes muestra el listado dentro del layout", async () => {
    await pintarEn("/app/ordenes");

    expect(screen.getByRole("heading", { name: "Órdenes" })).toBeTruthy();
    expect(await screen.findByRole("row", { name: /Fuga en el sello/ })).toBeTruthy();
  });

  it("el listado enlaza a la ficha de cada orden", async () => {
    await pintarEn("/app/ordenes");

    const enlace = await screen.findByRole("link", { name: "Orden 12" });

    expect(enlace.getAttribute("href")).toBe("/app/ordenes/12");
  });

  it("/app/ordenes/12 muestra la ficha dentro del layout, con un enlace para volver", async () => {
    await pintarEn("/app/ordenes/12");

    expect(await screen.findByRole("heading", { name: "Orden 12" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Volver a órdenes" }).getAttribute("href")).toBe(
      "/app/ordenes",
    );
  });

  it("avisa cuando el id de la ruta no es válido", async () => {
    await pintarEn("/app/ordenes/abc");

    expect((await screen.findByRole("alert")).textContent).toBe("La orden no existe.");
  });
});
