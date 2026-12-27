import { QueryClient } from "@tanstack/react-query";
import { RouterProvider, createMemoryHistory, createRouter } from "@tanstack/react-router";
import { act, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";

import { setUsuarioId } from "@/lib/usuario-actual";

import { routeTree } from "@/routeTree.gen";

async function pintarEn(ruta: string) {
  const router = createRouter({
    routeTree,
    context: { queryClient: new QueryClient() },
    history: createMemoryHistory({ initialEntries: [ruta] }),
  });
  await router.load();
  render(<RouterProvider router={router} />);
  return router;
}

describe("Layout de la aplicación", () => {
  beforeEach(() => {
    setUsuarioId(null);
  });

  it("enlaza a las tres secciones de la aplicación", async () => {
    await pintarEn("/app/equipos");

    expect(screen.getByRole("link", { name: "Equipos" }).getAttribute("href")).toBe("/app/equipos");
    expect(screen.getByRole("link", { name: "Incidencias" }).getAttribute("href")).toBe(
      "/app/incidencias",
    );
    expect(screen.getByRole("link", { name: "Órdenes" }).getAttribute("href")).toBe("/app/ordenes");
  });

  it("muestra la página de la sección dentro del layout", async () => {
    await pintarEn("/app/incidencias");

    expect(screen.getByRole("heading", { name: "Incidencias" })).toBeTruthy();
  });

  it("marca como activa la sección en la que estás", async () => {
    await pintarEn("/app/incidencias");

    const activo = screen.getByRole("link", { name: "Incidencias" }).closest("[data-active]");
    expect(activo?.getAttribute("data-active")).toBe("true");
    const otro = screen.getByRole("link", { name: "Equipos" }).closest("[data-active]");
    expect(otro?.getAttribute("data-active")).toBe("false");
  });

  it("tiene un enlace al inicio de la aplicación con el logo", async () => {
    await pintarEn("/app/equipos");

    expect(
      screen.getByRole("link", { name: "Mantix, inicio de la aplicación" }).getAttribute("href"),
    ).toBe("/app");
  });

  it("enlaza también a los indicadores", async () => {
    await pintarEn("/app/equipos");

    expect(screen.getByRole("link", { name: "Indicadores" }).getAttribute("href")).toBe(
      "/app/indicadores",
    );
  });

  it("ofrece cerrar sesión", async () => {
    await pintarEn("/app/equipos");

    expect(screen.getByRole("button", { name: "Cerrar sesión" })).toBeTruthy();
  });

  it("lleva a /login cuando se pierde la sesión estando dentro", async () => {
    setUsuarioId(2);
    const router = await pintarEn("/app/equipos");

    act(() => setUsuarioId(null));

    await waitFor(() => expect(router.state.location.pathname).toBe("/login"));
    expect(await screen.findByRole("heading", { name: "Iniciar sesión" })).toBeTruthy();
  });

  it("no redirige si nunca hubo sesión (la guarda es la que decide)", async () => {
    const router = await pintarEn("/app/equipos");

    expect(router.state.location.pathname).toBe("/app/equipos");
  });
});
