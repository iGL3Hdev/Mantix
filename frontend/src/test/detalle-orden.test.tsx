import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setUsuarioId } from "@/lib/usuario-actual";
import type { EntradaHistorial } from "@/modules/historial/types";
import { DetalleOrden } from "@/modules/ordenes/components/DetalleOrden";
import type { Orden } from "@/modules/ordenes/types";
import type { Usuario } from "@/modules/usuarios/types";

const ASIGNADA: Orden = {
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
const PENDIENTE: Orden = {
  ...ASIGNADA,
  id: 13,
  estado: "PENDIENTE",
  tecnico: null,
};
const RESUELTA: Orden = {
  ...ASIGNADA,
  id: 14,
  estado: "RESUELTA",
  resolucion: "Sello cambiado y probado.",
  fechaInicio: "2026-10-18T11:00:00Z",
  fechaFin: "2026-10-18T14:30:00Z",
};
const EN_CURSO: Orden = {
  ...ASIGNADA,
  id: 15,
  estado: "EN_CURSO",
  fechaInicio: "2026-10-18T11:00:00Z",
};
const HISTORIAL: EntradaHistorial[] = [
  {
    id: 1,
    tipoEntidad: "ORDEN",
    entidadId: 12,
    accion: "ALTA",
    valorAnterior: null,
    valorNuevo: "PENDIENTE",
    origenId: null,
    usuario: { id: 1, nombre: "Luis Gómez" },
    fecha: "2026-10-18T10:00:00Z",
    comentario: null,
  },
  {
    id: 2,
    tipoEntidad: "ORDEN",
    entidadId: 12,
    accion: "CAMBIO_ESTADO",
    valorAnterior: "PENDIENTE",
    valorNuevo: "ASIGNADA",
    origenId: null,
    usuario: { id: 1, nombre: "Luis Gómez" },
    fecha: "2026-10-18T10:05:00Z",
    comentario: null,
  },
];

const fetchMock = vi.fn();
const ORDENES: Record<number, Orden> = { 12: ASIGNADA, 13: PENDIENTE, 14: RESUELTA, 15: EN_CURSO };
const USUARIOS: Usuario[] = [
  { id: 1, nombre: "Luis Gómez", email: "luis@mantix.test", perfil: "RESPONSABLE", activo: true },
  { id: 2, nombre: "Ana Ruiz", email: "ana@mantix.test", perfil: "TECNICO", activo: true },
  { id: 4, nombre: "Marta Sanz", email: "marta@mantix.test", perfil: "TECNICO", activo: true },
];
// Copia que el mock modifica al hacer una acción; se rehace antes de cada test.
let actuales: Record<number, Orden> = {};
let rechazo: { estado: number; codigo: string; detail: string } | null = null;

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

function pintar(ordenId = 12) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <DetalleOrden ordenId={ordenId} />
    </QueryClientProvider>,
  );
}

// El valor que acompaña a un término de la ficha: <dt>Estado</dt><dd>Asignada</dd>
function valorDe(termino: string) {
  return screen.getByText(termino).nextElementSibling?.textContent;
}

describe("DetalleOrden", () => {
  beforeEach(() => {
    localStorage.clear();
    actuales = { ...ORDENES };
    rechazo = null;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (url === "/api/usuarios") return respuestaJson(USUARIOS);
      const accion =
        /^\/api\/ordenes\/(\d+)\/(empezar|validar|asignar|reasignar|resolver|rechazar|cancelar)$/.exec(
          url,
        );
      if (accion && peticion?.method === "POST") {
        if (rechazo !== null) {
          return respuestaJson({ codigo: rechazo.codigo, detail: rechazo.detail }, rechazo.estado);
        }
        const id = Number(accion[1]);
        const actual = actuales[id] as Orden;
        const cuerpo =
          typeof peticion.body === "string"
            ? (JSON.parse(peticion.body) as { tecnicoId?: number; resolucion?: string })
            : {};
        const elegido = USUARIOS.find((usuario) => usuario.id === cuerpo.tecnicoId);
        const tecnico = elegido ? { id: elegido.id, nombre: elegido.nombre } : actual.tecnico;
        let nueva: Orden;
        if (accion[2] === "empezar") {
          nueva = { ...actual, estado: "EN_CURSO", fechaInicio: "2026-10-18T11:00:00Z" };
        } else if (accion[2] === "validar") {
          nueva = { ...actual, estado: "CERRADA" };
        } else if (accion[2] === "resolver") {
          nueva = {
            ...actual,
            estado: "RESUELTA",
            resolucion: cuerpo.resolucion ?? null,
            fechaFin: "2026-10-18T14:30:00Z",
          };
        } else if (accion[2] === "rechazar") {
          nueva = { ...actual, estado: "EN_CURSO", fechaFin: null };
        } else if (accion[2] === "cancelar") {
          nueva = { ...actual, estado: "CANCELADA" };
        } else {
          nueva = { ...actual, estado: "ASIGNADA", tecnico };
        }
        actuales[id] = nueva;
        return respuestaJson(nueva);
      }
      const historial = /^\/api\/ordenes\/(\d+)\/historial$/.exec(url);
      if (historial) return respuestaJson(historial[1] === "12" ? HISTORIAL : []);
      const ficha = /^\/api\/ordenes\/(\d+)$/.exec(url);
      const orden = ficha ? actuales[Number(ficha[1])] : undefined;
      if (orden) return respuestaJson(orden);
      return respuestaJson({ codigo: "NO_ENCONTRADO", detail: "No existe" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llega la orden", () => {
    pintar();

    expect(screen.getByText("Cargando orden…")).toBeTruthy();
  });

  it("muestra el número de orden y sus datos", async () => {
    pintar();

    expect(await screen.findByRole("heading", { name: "Orden 12", level: 1 })).toBeTruthy();
    expect(valorDe("Incidencia")).toBe("Fuga en el sello");
    expect(valorDe("Equipo")).toBe("BOM-001 · Bomba de agua principal");
    expect(valorDe("Estado")).toBe("Asignada");
    expect(valorDe("Técnico")).toBe("Ana Ruiz");
    expect(valorDe("Creada por")).toBe("Luis Gómez");
    expect(valorDe("Creación")).toBe("18/10/2026, 12:00");
    expect(valorDe("Inicio")).toBe("—");
    expect(valorDe("Fin")).toBe("—");
    expect(valorDe("Descripción")).toBe("Cambiar el sello del eje.");
    expect(valorDe("Resolución")).toBe("—");
  });

  it("dice «Sin asignar» cuando la orden no tiene técnico", async () => {
    pintar(13);
    await screen.findByRole("heading", { name: "Orden 13" });

    expect(valorDe("Técnico")).toBe("Sin asignar");
  });

  it("muestra las fechas de inicio y fin y la resolución de una orden resuelta", async () => {
    pintar(14);
    await screen.findByRole("heading", { name: "Orden 14" });

    expect(valorDe("Estado")).toBe("Resuelta");
    expect(valorDe("Inicio")).toBe("18/10/2026, 13:00");
    expect(valorDe("Fin")).toBe("18/10/2026, 16:30");
    expect(valorDe("Resolución")).toBe("Sello cambiado y probado.");
  });

  it("muestra el historial de la orden", async () => {
    pintar();

    const lista = await screen.findByRole("list", { name: "Historial" });

    const entradas = await within(lista).findAllByRole("listitem");
    expect(entradas).toHaveLength(2);
    expect(entradas[1]?.textContent).toContain("Estado: Pendiente → Asignada");
  });

  it("avisa si no se puede cargar la orden", async () => {
    pintar(99);

    expect((await screen.findByRole("alert")).textContent).toBe("No se ha podido cargar la orden.");
  });

  describe("acciones", () => {
    function peticionesPost() {
      return fetchMock.mock.calls.filter(([, peticion]) => peticion?.method === "POST");
    }

    it("una orden asignada ofrece empezar, pero no validar", async () => {
      pintar(12);

      expect(await screen.findByRole("button", { name: "Empezar" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Validar" })).toBeNull();
    });

    it("una orden resuelta ofrece validar, pero no empezar", async () => {
      pintar(14);

      expect(await screen.findByRole("button", { name: "Validar" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Empezar" })).toBeNull();
    });

    it("una orden pendiente no ofrece ninguna de las dos", async () => {
      pintar(13);

      await screen.findByRole("heading", { name: "Orden 13" });
      expect(screen.queryByRole("button", { name: "Empezar" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Validar" })).toBeNull();
    });

    it("empieza la orden y actualiza la ficha", async () => {
      pintar(12);

      fireEvent.click(await screen.findByRole("button", { name: "Empezar" }));

      await waitFor(() => expect(valorDe("Estado")).toBe("En curso"));
      const [url] = peticionesPost()[0] as [string, RequestInit];
      expect(url).toBe("/api/ordenes/12/empezar");
      expect(valorDe("Inicio")).toBe("18/10/2026, 13:00");
      expect(screen.queryByRole("button", { name: "Empezar" })).toBeNull();
    });

    it("valida la orden y actualiza la ficha", async () => {
      pintar(14);

      fireEvent.click(await screen.findByRole("button", { name: "Validar" }));

      await waitFor(() => expect(valorDe("Estado")).toBe("Cerrada"));
      const [url] = peticionesPost()[0] as [string, RequestInit];
      expect(url).toBe("/api/ordenes/14/validar");
      expect(screen.queryByRole("button", { name: "Validar" })).toBeNull();
    });

    it("si la API rechaza la acción, enseña el motivo y no cambia la ficha", async () => {
      rechazo = {
        estado: 403,
        codigo: "RN-06",
        detail: "Solo el técnico asignado puede empezar la orden.",
      };
      pintar(12);

      fireEvent.click(await screen.findByRole("button", { name: "Empezar" }));

      expect((await screen.findByRole("alert")).textContent).toContain(
        "Solo el técnico asignado puede empezar la orden.",
      );
      expect(valorDe("Estado")).toBe("Asignada");
    });

    describe("asignar y reasignar", () => {
      it("una orden pendiente ofrece asignar, pero no reasignar", async () => {
        pintar(13);

        expect(await screen.findByRole("button", { name: "Asignar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Reasignar" })).toBeNull();
      });

      it("una orden asignada ofrece reasignar, pero no asignar", async () => {
        pintar(12);

        expect(await screen.findByRole("button", { name: "Reasignar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Asignar" })).toBeNull();
      });

      it("una orden resuelta no ofrece ninguna de las dos", async () => {
        pintar(14);

        await screen.findByRole("heading", { name: "Orden 14" });
        expect(screen.queryByRole("button", { name: "Asignar" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Reasignar" })).toBeNull();
      });

      it("asigna el técnico elegido y actualiza la ficha", async () => {
        pintar(13);
        fireEvent.click(await screen.findByRole("button", { name: "Asignar" }));
        const dialogo = await screen.findByRole("dialog", { name: "Asignar técnico" });
        await within(dialogo).findByRole("option", { name: "Ana Ruiz" });
        fireEvent.change(within(dialogo).getByRole("combobox", { name: "Técnico" }), {
          target: { value: "2" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar asignación" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(url).toBe("/api/ordenes/13/asignar");
        expect(JSON.parse(String(peticion.body))).toEqual({ tecnicoId: 2 });
        await waitFor(() => expect(valorDe("Estado")).toBe("Asignada"));
        expect(valorDe("Técnico")).toBe("Ana Ruiz");
      });

      it("reasigna a otro técnico, sin ofrecer al actual", async () => {
        pintar(12);
        fireEvent.click(await screen.findByRole("button", { name: "Reasignar" }));
        const dialogo = await screen.findByRole("dialog", { name: "Reasignar técnico" });
        await within(dialogo).findByRole("option", { name: "Marta Sanz" });
        expect(within(dialogo).queryByRole("option", { name: "Ana Ruiz" })).toBeNull();
        fireEvent.change(within(dialogo).getByRole("combobox", { name: "Técnico" }), {
          target: { value: "4" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar reasignación" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(url).toBe("/api/ordenes/12/reasignar");
        expect(JSON.parse(String(peticion.body))).toEqual({ tecnicoId: 4 });
        await waitFor(() => expect(valorDe("Técnico")).toBe("Marta Sanz"));
      });

      it("si la API rechaza el cambio, enseña el motivo y deja el diálogo abierto", async () => {
        rechazo = {
          estado: 409,
          codigo: "RN-24",
          detail: "Solo se cambia de técnico mientras la orden está asignada.",
        };
        pintar(12);
        fireEvent.click(await screen.findByRole("button", { name: "Reasignar" }));
        const dialogo = await screen.findByRole("dialog", { name: "Reasignar técnico" });
        await within(dialogo).findByRole("option", { name: "Marta Sanz" });
        fireEvent.change(within(dialogo).getByRole("combobox", { name: "Técnico" }), {
          target: { value: "4" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar reasignación" }));

        expect((await within(dialogo).findByRole("alert")).textContent).toContain(
          "Solo se cambia de técnico mientras la orden está asignada.",
        );
        expect(screen.getByRole("dialog")).toBeTruthy();
      });
    });

    describe("resolver, rechazar y cancelar", () => {
      it("una orden en curso ofrece resolver y cancelar, pero no rechazar", async () => {
        pintar(15);

        expect(await screen.findByRole("button", { name: "Resolver" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Rechazar" })).toBeNull();
      });

      it("una orden resuelta ofrece rechazar, pero ni resolver ni cancelar", async () => {
        pintar(14);

        expect(await screen.findByRole("button", { name: "Rechazar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Resolver" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
      });

      it("una orden pendiente ofrece cancelar, pero ni resolver ni rechazar", async () => {
        pintar(13);

        expect(await screen.findByRole("button", { name: "Cancelar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Resolver" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Rechazar" })).toBeNull();
      });

      it("una orden asignada también ofrece cancelar", async () => {
        pintar(12);

        expect(await screen.findByRole("button", { name: "Cancelar" })).toBeTruthy();
      });

      it("la resolución admite 5000 caracteres y el motivo 500", async () => {
        pintar(15);
        fireEvent.click(await screen.findByRole("button", { name: "Resolver" }));
        const resolver = await screen.findByRole("dialog", { name: "Resolver la orden" });
        expect(
          within(resolver).getByRole("textbox", { name: "Resolución" }).getAttribute("maxlength"),
        ).toBe("5000");
        fireEvent.keyDown(resolver, { key: "Escape" });
        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());

        fireEvent.click(screen.getByRole("button", { name: "Cancelar" }));
        const cancelar = await screen.findByRole("dialog", { name: "Cancelar la orden" });
        expect(
          within(cancelar).getByRole("textbox", { name: "Motivo" }).getAttribute("maxlength"),
        ).toBe("500");
      });

      it("resuelve la orden con la resolución y actualiza la ficha", async () => {
        pintar(15);
        fireEvent.click(await screen.findByRole("button", { name: "Resolver" }));
        const dialogo = await screen.findByRole("dialog", { name: "Resolver la orden" });
        fireEvent.change(within(dialogo).getByRole("textbox", { name: "Resolución" }), {
          target: { value: "  Sello cambiado  " },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar resolución" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(url).toBe("/api/ordenes/15/resolver");
        expect(JSON.parse(String(peticion.body))).toEqual({ resolucion: "Sello cambiado" });
        await waitFor(() => expect(valorDe("Estado")).toBe("Resuelta"));
        expect(valorDe("Resolución")).toBe("Sello cambiado");
      });

      it("rechaza la resolución con el motivo y la orden vuelve a estar en curso", async () => {
        pintar(14);
        fireEvent.click(await screen.findByRole("button", { name: "Rechazar" }));
        const dialogo = await screen.findByRole("dialog", { name: "Rechazar la resolución" });
        fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
          target: { value: "Sigue goteando" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar rechazo" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(url).toBe("/api/ordenes/14/rechazar");
        expect(JSON.parse(String(peticion.body))).toEqual({ comentario: "Sigue goteando" });
        await waitFor(() => expect(valorDe("Estado")).toBe("En curso"));
        expect(valorDe("Fin")).toBe("—");
      });

      it("cancela la orden con el motivo y quita las acciones", async () => {
        pintar(12);
        fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
        const dialogo = await screen.findByRole("dialog", { name: "Cancelar la orden" });
        fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
          target: { value: "Ya no hace falta" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar cancelación" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(url).toBe("/api/ordenes/12/cancelar");
        expect(JSON.parse(String(peticion.body))).toEqual({ comentario: "Ya no hace falta" });
        await waitFor(() => expect(valorDe("Estado")).toBe("Cancelada"));
        expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Empezar" })).toBeNull();
      });

      it("si la API rechaza la cancelación, enseña el motivo y deja el diálogo abierto", async () => {
        rechazo = {
          estado: 409,
          codigo: "RN-23",
          detail: "La orden ya está cancelada.",
        };
        pintar(12);
        fireEvent.click(await screen.findByRole("button", { name: "Cancelar" }));
        const dialogo = await screen.findByRole("dialog", { name: "Cancelar la orden" });
        fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
          target: { value: "Ya no hace falta" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar cancelación" }));

        expect((await within(dialogo).findByRole("alert")).textContent).toContain(
          "La orden ya está cancelada.",
        );
        expect(screen.getByRole("dialog")).toBeTruthy();
      });
    });

    // Los botones dependen también de quién actúa (RN-05 y RN-06). Mientras llega la lista de
    // usuarios no se ofrece nada, así que las pruebas "no se ofrece" van detrás de una "sí se ofrece".
    describe("según el usuario", () => {
      const botones = (...nombres: string[]) =>
        nombres.map((nombre) => screen.queryByRole("button", { name: nombre }));

      it("sin usuario elegido se ofrece todo, y la API pedirá elegir uno", async () => {
        pintar(12);

        expect(await screen.findByRole("button", { name: "Empezar" })).toBeTruthy();
        expect(botones("Reasignar", "Cancelar").every((boton) => boton !== null)).toBe(true);
      });

      it("el responsable puede asignar y cancelar una orden pendiente", async () => {
        setUsuarioId(1);
        pintar(13);

        expect(await screen.findByRole("button", { name: "Asignar" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
      });

      it("el responsable puede reasignar y cancelar, pero no empezar la orden de otro", async () => {
        setUsuarioId(1);
        pintar(12);

        expect(await screen.findByRole("button", { name: "Reasignar" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Cancelar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Empezar" })).toBeNull();
      });

      it("el responsable puede validar y rechazar una orden resuelta", async () => {
        setUsuarioId(1);
        pintar(14);

        expect(await screen.findByRole("button", { name: "Validar" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Rechazar" })).toBeTruthy();
      });

      it("el responsable puede cancelar una orden en curso, pero no resolverla", async () => {
        setUsuarioId(1);
        pintar(15);

        expect(await screen.findByRole("button", { name: "Cancelar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Resolver" })).toBeNull();
      });

      it("el técnico asignado puede empezar, pero no reasignar ni cancelar", async () => {
        setUsuarioId(2);
        pintar(12);

        expect(await screen.findByRole("button", { name: "Empezar" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Reasignar" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
      });

      it("el técnico asignado puede resolver, pero no cancelar", async () => {
        setUsuarioId(2);
        pintar(15);

        expect(await screen.findByRole("button", { name: "Resolver" })).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Cancelar" })).toBeNull();
      });

      it("el técnico no puede validar ni rechazar una resolución", async () => {
        setUsuarioId(2);
        pintar(14);

        await screen.findByRole("heading", { name: "Orden 14" });
        expect(botones("Validar", "Rechazar")).toEqual([null, null]);
      });

      it("un técnico que no es el asignado no ve ninguna acción", async () => {
        setUsuarioId(4);
        pintar(12);

        await screen.findByRole("heading", { name: "Orden 12" });
        expect(botones("Empezar", "Reasignar", "Cancelar")).toEqual([null, null, null]);
      });
    });
  });
});
