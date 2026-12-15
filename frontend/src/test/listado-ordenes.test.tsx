import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  RouterProvider,
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ListadoOrdenes } from "@/modules/ordenes/components/ListadoOrdenes";
import type { Orden } from "@/modules/ordenes/types";
import type { Usuario } from "@/modules/usuarios/types";

const REPARAR_SELLO: Orden = {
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
const REVISAR_MOTOR: Orden = {
  ...REPARAR_SELLO,
  id: 13,
  incidencia: { id: 6, titulo: "Ruido en el motor" },
  equipo: { id: 8, codigo: "PRE-002", nombre: "Prensa hidráulica" },
  estado: "PENDIENTE",
  tecnico: null,
};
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
// Lo que devuelve /api/ordenes; /api/usuarios siempre devuelve los tres usuarios.
let ordenes: () => Response;

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

// El listado lleva enlaces, y un enlace solo funciona dentro de un router: montamos uno mínimo,
// con el listado en "/" y una página de ficha de mentira.
async function pintar() {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const raiz = createRootRoute({ component: ListadoOrdenes });
  const ficha = createRoute({
    getParentRoute: () => raiz,
    path: "/app/ordenes/$ordenId",
    component: () => <p>Ficha</p>,
  });
  const router = createRouter({
    routeTree: raiz.addChildren([ficha]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
  });
  await router.load();
  render(
    <QueryClientProvider client={cliente}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

// Parámetros de la última petición de la lista de órdenes (ignora la de usuarios).
function ultimosParametros() {
  const peticiones = fetchMock.mock.calls
    .map((llamada) => String(llamada[0]))
    .filter((url) => url.startsWith("/api/ordenes"));
  return new URL(peticiones.at(-1) ?? "", "http://localhost").searchParams;
}

describe("ListadoOrdenes", () => {
  beforeEach(() => {
    localStorage.clear();
    ordenes = () => respuestaJson([REPARAR_SELLO, REVISAR_MOTOR]);
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string) =>
      url.startsWith("/api/usuarios") ? respuestaJson([LUIS, ANA, PEDRO]) : ordenes(),
    );
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llegan las órdenes", async () => {
    await pintar();

    expect(screen.getByText("Cargando órdenes…")).toBeTruthy();
  });

  it("muestra una fila por orden con sus datos", async () => {
    await pintar();

    const fila = await screen.findByRole("row", { name: /Fuga en el sello/ });
    const celdas = within(fila)
      .getAllByRole("cell")
      .map((celda) => celda.textContent);
    expect(celdas).toEqual([
      "Orden 12",
      "Fuga en el sello",
      "BOM-001",
      "Asignada",
      "Ana Ruiz",
      "18/10/2026, 12:00",
    ]);
  });

  it("dice «Sin asignar» cuando la orden no tiene técnico", async () => {
    await pintar();

    const fila = await screen.findByRole("row", { name: /Ruido en el motor/ });

    expect(within(fila).getAllByRole("cell")[4]?.textContent).toBe("Sin asignar");
  });

  it("filtra por estado", async () => {
    await pintar();
    await screen.findByRole("row", { name: /Fuga en el sello/ });

    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "EN_CURSO" },
    });

    await waitFor(() => expect(ultimosParametros().get("estado")).toBe("EN_CURSO"));
  });

  it("el filtro de técnico ofrece solo a los técnicos activos", async () => {
    await pintar();

    expect(await screen.findByRole("option", { name: "Ana Ruiz" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Luis Gómez" })).toBeNull();
    expect(screen.queryByRole("option", { name: "Pedro Gil" })).toBeNull();
  });

  it("filtra por técnico", async () => {
    await pintar();
    await screen.findByRole("option", { name: "Ana Ruiz" });

    fireEvent.change(screen.getByRole("combobox", { name: "Técnico" }), {
      target: { value: "2" },
    });

    await waitFor(() => expect(ultimosParametros().get("tecnicoId")).toBe("2"));
  });

  it("avisa de que todavía no hay órdenes cuando no hay ninguna y no se ha filtrado", async () => {
    ordenes = () => respuestaJson([]);
    await pintar();

    expect(await screen.findByText("Todavía no hay órdenes.")).toBeTruthy();
  });

  it("avisa de que no hay órdenes con esos filtros cuando se ha filtrado", async () => {
    ordenes = () => respuestaJson([]);
    await pintar();
    await screen.findByText("Todavía no hay órdenes.");

    fireEvent.change(screen.getByRole("combobox", { name: "Estado" }), {
      target: { value: "CERRADA" },
    });

    expect(await screen.findByText("No hay órdenes con estos filtros.")).toBeTruthy();
  });

  it("avisa si no se pueden cargar", async () => {
    ordenes = () => respuestaJson({ codigo: "ERROR_INTERNO", detail: "Error." }, 500);
    await pintar();

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se han podido cargar las órdenes.",
    );
  });

  it("el número de cada orden enlaza a su ficha", async () => {
    await pintar();

    const enlace = await screen.findByRole("link", { name: "Orden 12" });

    expect(enlace.getAttribute("href")).toBe("/app/ordenes/12");
  });
});
