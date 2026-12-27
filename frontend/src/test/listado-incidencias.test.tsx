import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { pagina } from "@/test/paginas";
import type { Equipo } from "@/modules/equipos/types";
import { ListadoIncidencias } from "@/modules/incidencias/components/ListadoIncidencias";
import type { Incidencia } from "@/modules/incidencias/types";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

const FUGA: Incidencia = {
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
const RUIDO: Incidencia = {
  ...FUGA,
  id: 6,
  equipo: { id: 8, codigo: "PRE-002", nombre: "Prensa hidráulica" },
  titulo: "Ruido en el motor",
  prioridad: "CRITICA",
  estado: "ABIERTA",
  ordenActivaId: null,
};
const BOMBA: Equipo = {
  id: 7,
  codigo: "BOM-001",
  nombre: "Bomba de agua principal",
  fabricante: "Grundfos",
  modelo: "CR 10",
  numeroSerie: "A1234",
  ubicacion: { id: 1, nombre: "Planta 1 – Zona A" },
  estado: "OPERATIVO",
  fechaAlta: "2026-10-18",
};
const PRENSA: Equipo = {
  ...BOMBA,
  id: 8,
  codigo: "PRE-002",
  nombre: "Prensa hidráulica",
  estado: "AVERIADO",
};

const fetchMock = vi.fn();
// Lo que devuelve /api/incidencias; /api/equipos siempre devuelve los dos equipos.
let incidencias: () => Response;

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

// El listado lleva enlaces, y un enlace solo funciona dentro de un router: montamos uno mínimo,
// con el listado en "/" y una página de detalle de mentira.
async function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const raiz = createRootRoute({ component: ListadoIncidencias });
  const detalle = createRoute({
    getParentRoute: () => raiz,
    path: "/app/incidencias/$incidenciaId",
    component: () => <p>Detalle</p>,
  });
  const router = createRouter({
    routeTree: raiz.addChildren([detalle]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

// Parámetros de la última petición de la lista de incidencias (ignora la de equipos).
function ultimosParametros() {
  const peticiones = fetchMock.mock.calls
    .map((llamada) => String(llamada[0]))
    .filter((url) => url.startsWith("/api/incidencias"));
  return new URL(peticiones.at(-1) ?? "", "http://localhost").searchParams;
}

describe("ListadoIncidencias", () => {
  beforeEach(() => {
    localStorage.clear();
    incidencias = () => respuestaJson(pagina([FUGA, RUIDO]));
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      url.startsWith("/api/equipos") ? respuestaJson(pagina([BOMBA, PRENSA])) : incidencias(),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llegan las incidencias", async () => {
    await pintar();

    expect(screen.getByText("Cargando incidencias…")).toBeTruthy();
  });

  it("muestra una fila por incidencia con sus datos", async () => {
    await pintar();

    const fila = await screen.findByRole("row", { name: /Fuga en el sello/ });
    const celdas = within(fila)
      .getAllByRole("cell")
      .map((celda) => celda.textContent);
    expect(celdas).toEqual([
      "Fuga en el sello",
      "BOM-001",
      "Alta",
      "En curso",
      "18/10/2026, 11:30",
    ]);
  });

  it("escribe la prioridad crítica con su tilde", async () => {
    await pintar();

    const fila = await screen.findByRole("row", { name: /Ruido en el motor/ });

    expect(within(fila).getAllByRole("cell")[2]?.textContent).toBe("Crítica");
  });

  it("filtra por estado", async () => {
    await pintar();
    await screen.findByRole("row", { name: /Fuga en el sello/ });

    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "ABIERTA" },
    });

    await waitFor(() => expect(ultimosParametros().get("estado")).toBe("ABIERTA"));
  });

  it("filtra por prioridad", async () => {
    await pintar();
    await screen.findByRole("row", { name: /Fuga en el sello/ });

    fireEvent.change(screen.getByRole("combobox", { name: "Prioridad" }), {
      target: { value: "CRITICA" },
    });

    await waitFor(() => expect(ultimosParametros().get("prioridad")).toBe("CRITICA"));
  });

  it("filtra por equipo", async () => {
    await pintar();
    await screen.findByRole("option", { name: "PRE-002 · Prensa hidráulica" });

    fireEvent.change(screen.getByRole("combobox", { name: "Equipo" }), {
      target: { value: "8" },
    });

    await waitFor(() => expect(ultimosParametros().get("equipoId")).toBe("8"));
  });

  it("avisa de que todavía no hay incidencias cuando no hay ninguna y no se ha filtrado", async () => {
    incidencias = () => respuestaJson(pagina([]));
    await pintar();

    expect(await screen.findByText("Todavía no hay incidencias.")).toBeTruthy();
  });

  it("avisa de que no hay incidencias con esos filtros cuando se ha filtrado", async () => {
    incidencias = () => respuestaJson(pagina([]));
    await pintar();
    await screen.findByText("Todavía no hay incidencias.");

    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "CERRADA" },
    });

    expect(await screen.findByText("No hay incidencias con estos filtros.")).toBeTruthy();
  });

  it("avisa si no se pueden cargar", async () => {
    incidencias = () => respuestaJson({ codigo: "ERROR_INTERNO", detail: "Error." }, 500);
    await pintar();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se han podido cargar las incidencias.",
    );
  });

  it("el título de cada incidencia enlaza a su ficha", async () => {
    await pintar();

    const enlace = await screen.findByRole("link", { name: "Fuga en el sello" });

    expect(enlace.getAttribute("href")).toBe("/app/incidencias/5");
  });
  describe("paginación y orden", () => {
    // Responde con la página que se pida, como si hubiera 45 incidencias en 3 páginas.
    function conTresPaginas() {
      fetchMock.mockImplementation(async (url: string) => {
        if (url.startsWith("/api/equipos")) return respuestaJson(pagina([BOMBA, PRENSA]));
        const numero = Number(new URL(url, "http://localhost").searchParams.get("page") ?? 0);
        return respuestaJson(
          pagina([FUGA, RUIDO], { pagina: numero, totalPaginas: 3, totalElementos: 45 }),
        );
      });
    }

    it("pide la primera página, las más recientes primero, y enseña el total", async () => {
      conTresPaginas();
      await pintar();

      expect(await screen.findByText("Página 1 de 3 · 45 incidencias")).toBeTruthy();
      expect(ultimosParametros().get("page")).toBe("0");
      expect(ultimosParametros().get("sort")).toBe("fechaApertura,desc");
    });

    it("«Siguiente» pide la página siguiente y «Anterior» vuelve", async () => {
      conTresPaginas();
      await pintar();
      await screen.findByText("Página 1 de 3 · 45 incidencias");
      expect(screen.getByRole("button", { name: "Anterior" }).hasAttribute("disabled")).toBe(true);

      fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
      expect(await screen.findByText("Página 2 de 3 · 45 incidencias")).toBeTruthy();
      expect(ultimosParametros().get("page")).toBe("1");

      fireEvent.click(screen.getByRole("button", { name: "Anterior" }));
      expect(await screen.findByText("Página 1 de 3 · 45 incidencias")).toBeTruthy();
    });

    it("al cambiar un filtro vuelve a la primera página", async () => {
      conTresPaginas();
      await pintar();
      await screen.findByText("Página 1 de 3 · 45 incidencias");
      fireEvent.click(screen.getByRole("button", { name: "Siguiente" }));
      await screen.findByText("Página 2 de 3 · 45 incidencias");

      fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
        target: { value: "ABIERTA" },
      });

      await waitFor(() => expect(ultimosParametros().get("estado")).toBe("ABIERTA"));
      expect(ultimosParametros().get("page")).toBe("0");
    });

    it("pulsar una cabecera ordena por esa columna y pulsarla otra vez invierte el sentido", async () => {
      conTresPaginas();
      await pintar();
      await screen.findByText("Página 1 de 3 · 45 incidencias");

      fireEvent.click(screen.getByRole("button", { name: "Título" }));
      await waitFor(() => expect(ultimosParametros().get("sort")).toBe("titulo,asc"));

      fireEvent.click(screen.getByRole("button", { name: "Título" }));
      await waitFor(() => expect(ultimosParametros().get("sort")).toBe("titulo,desc"));
    });

    it("la cabecera de Apertura empieza en descendente y pulsarla la pasa a ascendente", async () => {
      conTresPaginas();
      await pintar();
      await screen.findByText("Página 1 de 3 · 45 incidencias");
      expect(screen.getByRole("columnheader", { name: "Apertura" }).getAttribute("aria-sort")).toBe(
        "descending",
      );

      fireEvent.click(screen.getByRole("button", { name: "Apertura" }));

      await waitFor(() => expect(ultimosParametros().get("sort")).toBe("fechaApertura,asc"));
    });

    it("la prioridad se ordena por gravedad: primero de la más leve a la más grave y luego al revés", async () => {
      conTresPaginas();
      await pintar();
      await screen.findByText("Página 1 de 3 · 45 incidencias");

      fireEvent.click(screen.getByRole("button", { name: "Prioridad" }));
      await waitFor(() => expect(ultimosParametros().get("sort")).toBe("prioridad,asc"));

      fireEvent.click(screen.getByRole("button", { name: "Prioridad" }));
      await waitFor(() => expect(ultimosParametros().get("sort")).toBe("prioridad,desc"));
    });
  });
});
