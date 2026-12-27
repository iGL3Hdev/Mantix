import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DetalleEquipo } from "@/modules/equipos/components/DetalleEquipo";
import { setUsuarioId } from "@/lib/usuario-actual";
import type { Equipo } from "@/modules/equipos/types";
import type { EntradaHistorial } from "@/modules/historial/types";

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
const CINTA: Equipo = {
  id: 9,
  codigo: "CIN-001",
  nombre: "Cinta transportadora",
  fabricante: null,
  modelo: null,
  numeroSerie: null,
  ubicacion: { id: 2, nombre: "Planta 1 – Zona B" },
  estado: "BAJA",
  fechaAlta: "2026-10-20",
};
const PRENSA: Equipo = {
  ...BOMBA,
  id: 10,
  codigo: "PRE-002",
  nombre: "Prensa",
  estado: "AVERIADO",
};
const HISTORIAL: EntradaHistorial[] = [
  {
    id: 1,
    tipoEntidad: "EQUIPO",
    entidadId: 7,
    accion: "ALTA",
    valorAnterior: null,
    valorNuevo: "OPERATIVO",
    origenId: null,
    usuario: { id: 1, nombre: "Luis Gómez" },
    fecha: "2026-10-18T12:00:00Z",
    comentario: null,
  },
  {
    id: 2,
    tipoEntidad: "EQUIPO",
    entidadId: 7,
    accion: "CAMBIO_ESTADO",
    valorAnterior: "OPERATIVO",
    valorNuevo: "AVERIADO",
    origenId: 5,
    usuario: { id: 2, nombre: "Ana Ruiz" },
    fecha: "2026-10-19T08:30:00Z",
    comentario: "Fallo de rodamiento",
  },
];

const USUARIOS = [
  { id: 1, nombre: "Luis Gómez", email: "luis@mantix.test", perfil: "RESPONSABLE", activo: true },
  { id: 2, nombre: "Ana Ruiz", email: "ana@mantix.test", perfil: "TECNICO", activo: true },
];
const fetchMock = vi.fn();
// Los equipos "de la base de datos": las bajas y reactivaciones los modifican.
let equipos: Record<number, Equipo>;
// Si no es null, la baja y la reactivación fallan con este error de la API.
let rechazo: { estado: number; codigo: string; detail: string } | null;

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

function pintar(equipoId = 7) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <DetalleEquipo equipoId={equipoId} />
    </QueryClientProvider>,
  );
}

// El valor que acompaña a un término de la ficha: <dt>Fabricante</dt><dd>Grundfos</dd>
function valorDe(termino: string) {
  return screen.getByText(termino).nextElementSibling?.textContent;
}

function peticionesPost() {
  return fetchMock.mock.calls.filter(([, peticion]) => peticion?.method === "POST");
}

describe("DetalleEquipo", () => {
  beforeEach(() => {
    localStorage.clear();
    equipos = { 7: { ...BOMBA }, 9: { ...CINTA }, 10: { ...PRENSA } };
    rechazo = null;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (url === "/api/usuarios") return respuestaJson(USUARIOS);
      const accion = /^\/api\/equipos\/(\d+)\/(baja|reactivar)$/.exec(url);
      if (accion && peticion?.method === "POST") {
        if (rechazo !== null) return respuestaJson(rechazo, rechazo.estado);
        const id = Number(accion[1]);
        const nuevo = { ...equipos[id]!, estado: accion[2] === "baja" ? "BAJA" : "OPERATIVO" };
        equipos[id] = nuevo as Equipo;
        return respuestaJson(nuevo);
      }
      const historial = /^\/api\/equipos\/(\d+)\/historial$/.exec(url);
      if (historial) return respuestaJson(historial[1] === "7" ? HISTORIAL : []);
      const ficha = /^\/api\/equipos\/(\d+)$/.exec(url);
      const equipo = ficha ? equipos[Number(ficha[1])] : undefined;
      if (equipo) return respuestaJson(equipo);
      return respuestaJson({ codigo: "NO_ENCONTRADO", detail: "No existe" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llega el equipo", () => {
    pintar();

    expect(screen.getByText("Cargando equipo…")).toBeTruthy();
  });

  it("muestra la ficha del equipo", async () => {
    pintar();

    expect(await screen.findByRole("heading", { name: "Bomba de agua principal" })).toBeTruthy();
    expect(valorDe("Código")).toBe("BOM-001");
    expect(valorDe("Estado")).toBe("Operativo");
    expect(valorDe("Ubicación")).toBe("Planta 1 – Zona A");
    expect(valorDe("Fabricante")).toBe("Grundfos");
    expect(valorDe("Modelo")).toBe("CR 10");
    expect(valorDe("Número de serie")).toBe("A1234");
    expect(valorDe("Fecha de alta")).toBe("18/10/2026");
  });

  it("pone un guion donde falta un dato", async () => {
    pintar(9);

    await screen.findByRole("heading", { name: "Cinta transportadora" });
    expect(valorDe("Estado")).toBe("Baja");
    expect(valorDe("Fabricante")).toBe("—");
    expect(valorDe("Modelo")).toBe("—");
    expect(valorDe("Número de serie")).toBe("—");
  });

  it("muestra el historial con fecha, usuario, cambio y comentario", async () => {
    pintar();

    const lista = await screen.findByRole("list", { name: "Historial" });
    const entradas = await within(lista).findAllByRole("listitem");
    expect(entradas).toHaveLength(2);
    expect(entradas[0]?.textContent).toContain("18/10/2026, 14:00");
    expect(entradas[0]?.textContent).toContain("Luis Gómez");
    expect(entradas[0]?.textContent).toContain("Alta");
    expect(entradas[1]?.textContent).toContain("Ana Ruiz");
    expect(entradas[1]?.textContent).toContain("Estado: Operativo → Averiado");
    expect(entradas[1]?.textContent).toContain("Fallo de rodamiento");
  });

  it("avisa si el equipo no se puede cargar", async () => {
    pintar(99);

    expect((await screen.findByRole("alert")).textContent).toContain(
      "No se ha podido cargar el equipo",
    );
  });

  describe("acciones de baja y reactivación", () => {
    it("un equipo operativo se puede dar de baja, pero no reactivar", async () => {
      pintar(7);

      expect(await screen.findByRole("button", { name: "Dar de baja" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Reactivar" })).toBeNull();
    });

    it("un equipo de baja se puede reactivar, pero no dar de baja", async () => {
      pintar(9);

      expect(await screen.findByRole("button", { name: "Reactivar" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Dar de baja" })).toBeNull();
    });

    it("un equipo averiado no ofrece ninguna de las dos acciones", async () => {
      pintar(10);

      await screen.findByRole("heading", { name: "Prensa" });
      expect(screen.queryByRole("button", { name: "Dar de baja" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Reactivar" })).toBeNull();
    });

    it("pide el motivo y no deja confirmar la baja sin escribirlo", async () => {
      pintar(7);

      fireEvent.click(await screen.findByRole("button", { name: "Dar de baja" }));

      const dialogo = await screen.findByRole("dialog", { name: "Dar de baja el equipo" });
      const confirmar = within(dialogo).getByRole("button", { name: "Confirmar baja" });
      expect((confirmar as HTMLButtonElement).disabled).toBe(true);

      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "Equipo retirado de la línea" },
      });
      expect((confirmar as HTMLButtonElement).disabled).toBe(false);
    });

    it("da de baja el equipo con el motivo y actualiza la ficha", async () => {
      pintar(7);
      fireEvent.click(await screen.findByRole("button", { name: "Dar de baja" }));
      const dialogo = await screen.findByRole("dialog", { name: "Dar de baja el equipo" });
      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "  Equipo retirado de la línea  " },
      });

      fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar baja" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
      expect(url).toBe("/api/equipos/7/baja");
      expect(JSON.parse(String(peticion.body))).toEqual({
        comentario: "Equipo retirado de la línea",
      });
      await waitFor(() => expect(valorDe("Estado")).toBe("Baja"));
      expect(await screen.findByRole("button", { name: "Reactivar" })).toBeTruthy();
    });

    it("reactiva un equipo de baja con el motivo", async () => {
      pintar(9);
      fireEvent.click(await screen.findByRole("button", { name: "Reactivar" }));
      const dialogo = await screen.findByRole("dialog", { name: "Reactivar el equipo" });
      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "Vuelve a la línea" },
      });

      fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar reactivación" }));

      await waitFor(() => expect(valorDe("Estado")).toBe("Operativo"));
      const [url] = peticionesPost()[0] as [string, RequestInit];
      expect(url).toBe("/api/equipos/9/reactivar");
    });

    it("si la API rechaza la baja, enseña el motivo y deja el diálogo abierto", async () => {
      rechazo = {
        estado: 409,
        codigo: "RN-12",
        detail: "El equipo tiene incidencias sin cerrar.",
      };
      pintar(7);
      fireEvent.click(await screen.findByRole("button", { name: "Dar de baja" }));
      const dialogo = await screen.findByRole("dialog", { name: "Dar de baja el equipo" });
      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "Retirado" },
      });

      fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar baja" }));

      expect((await within(dialogo).findByRole("alert")).textContent).toContain(
        "El equipo tiene incidencias sin cerrar.",
      );
      expect(screen.getByRole("dialog")).toBeTruthy();
      expect(valorDe("Estado")).toBe("Operativo");
    });

    it("si no hay usuario elegido, pide que se elija uno", async () => {
      rechazo = {
        estado: 401,
        codigo: "USUARIO_NO_IDENTIFICADO",
        detail: "No hay sesión iniciada.",
      };
      pintar(7);
      fireEvent.click(await screen.findByRole("button", { name: "Dar de baja" }));
      const dialogo = await screen.findByRole("dialog", { name: "Dar de baja el equipo" });
      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "Retirado" },
      });

      fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar baja" }));

      expect((await within(dialogo).findByRole("alert")).textContent).toContain(
        "sesión ha caducado",
      );
    });
  });

  describe("según el usuario", () => {
    it("el responsable puede dar de baja un equipo operativo", async () => {
      setUsuarioId(1);
      pintar(7);

      expect(await screen.findByRole("button", { name: "Dar de baja" })).toBeTruthy();
    });

    it("el responsable puede reactivar un equipo de baja", async () => {
      setUsuarioId(1);
      pintar(9);

      expect(await screen.findByRole("button", { name: "Reactivar" })).toBeTruthy();
    });

    it("un técnico no puede dar de baja ni reactivar", async () => {
      setUsuarioId(2);
      pintar(7);
      await screen.findByRole("heading", { name: "Bomba de agua principal" });
      await waitFor(() =>
        expect(fetchMock.mock.calls.some(([url]) => url === "/api/usuarios")).toBe(true),
      );

      expect(screen.queryByRole("button", { name: "Dar de baja" })).toBeNull();
    });

    it("un técnico no puede reactivar un equipo de baja", async () => {
      setUsuarioId(2);
      pintar(9);
      await screen.findByRole("heading", { name: "Cinta transportadora" });
      await waitFor(() =>
        expect(fetchMock.mock.calls.some(([url]) => url === "/api/usuarios")).toBe(true),
      );

      expect(screen.queryByRole("button", { name: "Reactivar" })).toBeNull();
    });
  });
});
