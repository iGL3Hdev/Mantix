import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setUsuarioId } from "@/lib/usuario-actual";
import type { EntradaHistorial } from "@/modules/historial/types";
import { DetalleIncidencia } from "@/modules/incidencias/components/DetalleIncidencia";
import type { IncidenciaDetalle, PrioridadIncidencia } from "@/modules/incidencias/types";
import type { Usuario } from "@/modules/usuarios/types";

const FUGA: IncidenciaDetalle = {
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
  ordenes: [
    {
      id: 12,
      estado: "ASIGNADA",
      tecnico: { id: 2, nombre: "Ana Ruiz" },
      fechaCreacion: "2026-10-18T10:00:00Z",
    },
  ],
};
const SIN_ORDENES: IncidenciaDetalle = {
  ...FUGA,
  id: 6,
  titulo: "Ruido en el motor",
  estado: "ABIERTA",
  ordenActivaId: null,
  ordenes: [],
};
const CERRADA: IncidenciaDetalle = {
  ...SIN_ORDENES,
  id: 8,
  titulo: "Cable pelado",
  prioridad: "CRITICA",
  estado: "CERRADA",
  fechaCierre: "2026-10-19T15:00:00Z",
};
const SIN_TECNICO: IncidenciaDetalle = {
  ...SIN_ORDENES,
  id: 9,
  titulo: "Vibración excesiva",
  estado: "EN_CURSO",
  ordenes: [{ id: 13, estado: "PENDIENTE", tecnico: null, fechaCreacion: "2026-10-18T10:00:00Z" }],
};
const HISTORIAL: EntradaHistorial[] = [
  {
    id: 1,
    tipoEntidad: "INCIDENCIA",
    entidadId: 5,
    accion: "ALTA",
    valorAnterior: null,
    valorNuevo: "ABIERTA",
    origenId: null,
    usuario: { id: 2, nombre: "Ana Ruiz" },
    fecha: "2026-10-18T09:30:00Z",
    comentario: null,
  },
  {
    id: 2,
    tipoEntidad: "INCIDENCIA",
    entidadId: 5,
    accion: "CAMBIO_ESTADO",
    valorAnterior: "ABIERTA",
    valorNuevo: "EN_CURSO",
    origenId: 12,
    usuario: { id: 1, nombre: "Luis Gómez" },
    fecha: "2026-10-18T10:00:00Z",
    comentario: null,
  },
];

const USUARIOS: Usuario[] = [
  { id: 1, nombre: "Luis Gómez", email: "luis@mantix.test", perfil: "RESPONSABLE", activo: true },
  { id: 2, nombre: "Ana Ruiz", email: "ana@mantix.test", perfil: "TECNICO", activo: true },
];
const fetchMock = vi.fn();
const INCIDENCIAS: Record<number, IncidenciaDetalle> = {
  5: FUGA,
  6: SIN_ORDENES,
  8: CERRADA,
  9: SIN_TECNICO,
};

let actuales: Record<number, IncidenciaDetalle> = {};
let rechazo: { estado: number; codigo: string; detail: string } | null = null;

function respuestaJson(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": "application/json" },
  });
}

function pintar(incidenciaId = 5) {
  const cliente = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={cliente}>
      <DetalleIncidencia incidenciaId={incidenciaId} />
    </QueryClientProvider>,
  );
}

// El valor que acompaña a un término de la ficha: <dt>Estado</dt><dd>En curso</dd>
function valorDe(termino: string) {
  return screen.getByText(termino).nextElementSibling?.textContent;
}

describe("DetalleIncidencia", () => {
  beforeEach(() => {
    localStorage.clear();
    actuales = { ...INCIDENCIAS };
    rechazo = null;
    fetchMock.mockReset();
    fetchMock.mockImplementation(async (url: string, peticion?: RequestInit) => {
      if (url === "/api/usuarios") return respuestaJson(USUARIOS);
      if (url === "/api/ordenes" && peticion?.method === "POST") {
        if (rechazo !== null) {
          return respuestaJson({ codigo: rechazo.codigo, detail: rechazo.detail }, rechazo.estado);
        }
        const cuerpo = JSON.parse(String(peticion.body)) as { incidenciaId: number };
        const actual = actuales[cuerpo.incidenciaId] as IncidenciaDetalle;
        actuales[cuerpo.incidenciaId] = {
          ...actual,
          estado: "EN_CURSO",
          ordenActivaId: 20,
          ordenes: [
            ...actual.ordenes,
            { id: 20, estado: "PENDIENTE", tecnico: null, fechaCreacion: "2026-10-18T10:00:00Z" },
          ],
        };
        return respuestaJson({ id: 20 }, 201);
      }
      const accion = /^\/api\/incidencias\/(\d+)\/(descartar|reabrir|prioridad)$/.exec(url);
      if (accion && peticion?.method === "POST") {
        if (rechazo !== null) {
          return respuestaJson({ codigo: rechazo.codigo, detail: rechazo.detail }, rechazo.estado);
        }
        const id = Number(accion[1]);
        const actual = actuales[id] as IncidenciaDetalle;
        let nueva: IncidenciaDetalle;
        if (accion[2] === "prioridad") {
          const cuerpo = JSON.parse(String(peticion.body)) as { prioridad: PrioridadIncidencia };
          nueva = { ...actual, prioridad: cuerpo.prioridad };
        } else if (accion[2] === "descartar") {
          nueva = { ...actual, estado: "DESCARTADA" };
        } else {
          nueva = { ...actual, estado: "ABIERTA", fechaCierre: null };
        }
        actuales[id] = nueva;
        return respuestaJson(nueva);
      }
      const historial = /^\/api\/incidencias\/(\d+)\/historial$/.exec(url);
      if (historial) return respuestaJson(historial[1] === "5" ? HISTORIAL : []);
      const ficha = /^\/api\/incidencias\/(\d+)$/.exec(url);
      const incidencia = ficha ? actuales[Number(ficha[1])] : undefined;
      if (incidencia) return respuestaJson(incidencia);
      return respuestaJson({ codigo: "NO_ENCONTRADO", detail: "No existe" }, 404);
    });
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("indica que está cargando mientras llega la incidencia", () => {
    pintar();

    expect(screen.getByText("Cargando incidencia…")).toBeTruthy();
  });

  it("muestra el título y los datos de la incidencia", async () => {
    pintar();

    expect(await screen.findByRole("heading", { name: "Fuga en el sello", level: 1 })).toBeTruthy();
    expect(valorDe("Equipo")).toBe("BOM-001 · Bomba de agua principal");
    expect(valorDe("Estado")).toBe("En curso");
    expect(valorDe("Prioridad")).toBe("Alta");
    expect(valorDe("Reportada por")).toBe("Ana Ruiz");
    expect(valorDe("Apertura")).toBe("18/10/2026, 11:30");
    expect(valorDe("Cierre")).toBe("—");
    expect(valorDe("Descripción")).toBe("Gotea agua por el eje.");
  });

  it("muestra la fecha de cierre cuando la incidencia está cerrada", async () => {
    pintar(8);
    await screen.findByRole("heading", { name: "Cable pelado" });

    expect(valorDe("Prioridad")).toBe("Crítica");
    expect(valorDe("Cierre")).toBe("19/10/2026, 17:00");
  });

  it("lista las órdenes con su estado y su técnico", async () => {
    pintar();

    const lista = await screen.findByRole("list", { name: "Órdenes" });

    const elementos = within(lista).getAllByRole("listitem");
    expect(elementos.map((elemento) => elemento.textContent)).toEqual([
      "Orden 12 · Asignada · Ana Ruiz",
    ]);
  });

  it("dice «Sin asignar» cuando la orden no tiene técnico", async () => {
    pintar(9);

    const lista = await screen.findByRole("list", { name: "Órdenes" });

    expect(within(lista).getAllByRole("listitem")[0]?.textContent).toBe(
      "Orden 13 · Pendiente · Sin asignar",
    );
  });

  it("avisa de que todavía no hay órdenes", async () => {
    pintar(6);

    expect(await screen.findByText("Todavía no hay órdenes.")).toBeTruthy();
    expect(screen.queryByRole("list", { name: "Órdenes" })).toBeNull();
  });

  it("muestra el historial de la incidencia", async () => {
    pintar();

    const lista = await screen.findByRole("list", { name: "Historial" });

    const entradas = await within(lista).findAllByRole("listitem");
    expect(entradas).toHaveLength(2);
    expect(entradas[1]?.textContent).toContain("Estado: Abierta → En curso");
  });

  it("avisa si no se puede cargar la incidencia", async () => {
    pintar(99);

    expect((await screen.findByRole("alert")).textContent).toBe(
      "No se ha podido cargar la incidencia.",
    );
  });

  describe("acciones", () => {
    function peticionesPost() {
      return fetchMock.mock.calls.filter(([, peticion]) => peticion?.method === "POST");
    }

    it("una incidencia abierta ofrece descartar, pero no reabrir", async () => {
      pintar(6);

      expect(await screen.findByRole("button", { name: "Descartar" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Reabrir" })).toBeNull();
    });

    it("una incidencia cerrada ofrece reabrir, pero no descartar", async () => {
      pintar(8);

      expect(await screen.findByRole("button", { name: "Reabrir" })).toBeTruthy();
      expect(screen.queryByRole("button", { name: "Descartar" })).toBeNull();
    });

    it("una incidencia en curso no ofrece ninguna de las dos acciones", async () => {
      pintar(5);

      await screen.findByRole("heading", { name: "Fuga en el sello" });
      expect(screen.queryByRole("button", { name: "Descartar" })).toBeNull();
      expect(screen.queryByRole("button", { name: "Reabrir" })).toBeNull();
    });

    it("descarta la incidencia con el motivo y actualiza la ficha", async () => {
      pintar(6);
      fireEvent.click(await screen.findByRole("button", { name: "Descartar" }));
      const dialogo = await screen.findByRole("dialog", { name: "Descartar la incidencia" });
      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "  Falsa alarma  " },
      });

      fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar descarte" }));

      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
      expect(url).toBe("/api/incidencias/6/descartar");
      expect(JSON.parse(String(peticion.body))).toEqual({ comentario: "Falsa alarma" });
      await waitFor(() => expect(valorDe("Estado")).toBe("Descartada"));
      expect(screen.queryByRole("button", { name: "Descartar" })).toBeNull();
    });

    it("reabre una incidencia cerrada con el motivo", async () => {
      pintar(8);
      fireEvent.click(await screen.findByRole("button", { name: "Reabrir" }));
      const dialogo = await screen.findByRole("dialog", { name: "Reabrir la incidencia" });
      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "El fallo ha vuelto" },
      });

      fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar reapertura" }));

      await waitFor(() => expect(valorDe("Estado")).toBe("Abierta"));
      const [url] = peticionesPost()[0] as [string, RequestInit];
      expect(url).toBe("/api/incidencias/8/reabrir");
      expect(valorDe("Cierre")).toBe("—");
    });

    it("si la API rechaza el descarte, enseña el motivo y deja el diálogo abierto", async () => {
      rechazo = {
        estado: 409,
        codigo: "RN-16",
        detail: "Solo se puede descartar una incidencia abierta.",
      };
      pintar(6);
      fireEvent.click(await screen.findByRole("button", { name: "Descartar" }));
      const dialogo = await screen.findByRole("dialog", { name: "Descartar la incidencia" });
      fireEvent.change(within(dialogo).getByRole("textbox", { name: "Motivo" }), {
        target: { value: "Falsa alarma" },
      });

      fireEvent.click(within(dialogo).getByRole("button", { name: "Confirmar descarte" }));

      expect((await within(dialogo).findByRole("alert")).textContent).toContain(
        "Solo se puede descartar una incidencia abierta.",
      );
      expect(screen.getByRole("dialog")).toBeTruthy();
      expect(valorDe("Estado")).toBe("Abierta");
    });

    describe("cambio de prioridad", () => {
      function abrirDialogo() {
        fireEvent.click(screen.getByRole("button", { name: "Cambiar prioridad" }));
        return screen.findByRole("dialog", { name: "Cambiar la prioridad" });
      }

      it("se ofrece en las incidencias abiertas y en curso, pero no en las cerradas", async () => {
        pintar(6);
        expect(await screen.findByRole("button", { name: "Cambiar prioridad" })).toBeTruthy();
        cleanup();

        pintar(5);
        expect(await screen.findByRole("button", { name: "Cambiar prioridad" })).toBeTruthy();
        cleanup();

        pintar(8);
        await screen.findByRole("heading", { name: "Cable pelado" });
        expect(screen.queryByRole("button", { name: "Cambiar prioridad" })).toBeNull();
      });

      it("no deja guardar mientras no cambie la prioridad", async () => {
        pintar(6);
        await screen.findByRole("button", { name: "Cambiar prioridad" });

        const dialogo = await abrirDialogo();

        const selector = within(dialogo).getByLabelText("Prioridad") as HTMLSelectElement;
        expect(selector.value).toBe("ALTA");
        const guardar = within(dialogo).getByRole("button", { name: "Guardar prioridad" });
        expect((guardar as HTMLButtonElement).disabled).toBe(true);

        fireEvent.change(selector, { target: { value: "CRITICA" } });
        expect((guardar as HTMLButtonElement).disabled).toBe(false);
      });

      it("cambia la prioridad sin comentario y actualiza la ficha", async () => {
        pintar(6);
        await screen.findByRole("button", { name: "Cambiar prioridad" });
        const dialogo = await abrirDialogo();
        fireEvent.change(within(dialogo).getByLabelText("Prioridad"), {
          target: { value: "CRITICA" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar prioridad" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(url).toBe("/api/incidencias/6/prioridad");
        expect(JSON.parse(String(peticion.body))).toEqual({ prioridad: "CRITICA" });
        await waitFor(() => expect(valorDe("Prioridad")).toBe("Crítica"));
      });

      it("envía el comentario si se escribe, sin espacios sobrantes", async () => {
        pintar(6);
        await screen.findByRole("button", { name: "Cambiar prioridad" });
        const dialogo = await abrirDialogo();
        fireEvent.change(within(dialogo).getByLabelText("Prioridad"), {
          target: { value: "BAJA" },
        });
        fireEvent.change(within(dialogo).getByRole("textbox", { name: "Comentario (opcional)" }), {
          target: { value: "  Ya no afecta a la producción  " },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar prioridad" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(JSON.parse(String(peticion.body))).toEqual({
          prioridad: "BAJA",
          comentario: "Ya no afecta a la producción",
        });
      });

      it("si la API rechaza el cambio, enseña el motivo y deja el diálogo abierto", async () => {
        rechazo = {
          estado: 409,
          codigo: "RN-15",
          detail: "No se puede cambiar la prioridad de una incidencia cerrada.",
        };
        pintar(6);
        await screen.findByRole("button", { name: "Cambiar prioridad" });
        const dialogo = await abrirDialogo();
        fireEvent.change(within(dialogo).getByLabelText("Prioridad"), {
          target: { value: "CRITICA" },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar prioridad" }));

        expect((await within(dialogo).findByRole("alert")).textContent).toContain(
          "No se puede cambiar la prioridad de una incidencia cerrada.",
        );
        expect(screen.getByRole("dialog")).toBeTruthy();
        const selector = within(dialogo).getByLabelText("Prioridad") as HTMLSelectElement;
        expect(selector.value).toBe("CRITICA");
      });
    });

    describe("crear orden", () => {
      it("se ofrece solo en las incidencias abiertas", async () => {
        pintar(6);
        expect(await screen.findByRole("button", { name: "Crear orden" })).toBeTruthy();
        cleanup();

        pintar(5);
        await screen.findByRole("heading", { name: "Fuga en el sello" });
        expect(screen.queryByRole("button", { name: "Crear orden" })).toBeNull();
        cleanup();

        pintar(8);
        await screen.findByRole("heading", { name: "Cable pelado" });
        expect(screen.queryByRole("button", { name: "Crear orden" })).toBeNull();
      });

      it("crea la orden con la descripción y refresca la ficha", async () => {
        pintar(6);
        fireEvent.click(await screen.findByRole("button", { name: "Crear orden" }));
        const dialogo = await screen.findByRole("dialog", { name: "Crear orden de trabajo" });
        fireEvent.change(within(dialogo).getByRole("textbox", { name: "Descripción" }), {
          target: { value: "  Revisar los rodamientos.  " },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar orden" }));

        await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
        const [url, peticion] = peticionesPost()[0] as [string, RequestInit];
        expect(url).toBe("/api/ordenes");
        expect(JSON.parse(String(peticion.body))).toEqual({
          incidenciaId: 6,
          descripcion: "Revisar los rodamientos.",
        });
        await waitFor(() => expect(valorDe("Estado")).toBe("En curso"));
        const lista = await screen.findByRole("list", { name: "Órdenes" });
        expect(within(lista).getByText("Orden 20 · Pendiente · Sin asignar")).toBeTruthy();
        expect(screen.queryByRole("button", { name: "Crear orden" })).toBeNull();
      });

      it("si la API rechaza la orden, enseña el motivo y deja el diálogo abierto", async () => {
        rechazo = {
          estado: 409,
          codigo: "RN-19",
          detail: "Solo se puede crear una orden para una incidencia abierta.",
        };
        pintar(6);
        fireEvent.click(await screen.findByRole("button", { name: "Crear orden" }));
        const dialogo = await screen.findByRole("dialog", { name: "Crear orden de trabajo" });
        fireEvent.change(within(dialogo).getByRole("textbox", { name: "Descripción" }), {
          target: { value: "Revisar los rodamientos." },
        });

        fireEvent.click(within(dialogo).getByRole("button", { name: "Guardar orden" }));

        expect((await within(dialogo).findByRole("alert")).textContent).toContain(
          "Solo se puede crear una orden para una incidencia abierta.",
        );
        expect(screen.getByRole("dialog")).toBeTruthy();
      });
    });

    describe("según el usuario", () => {
      const usuariosPedidos = () => fetchMock.mock.calls.some(([url]) => url === "/api/usuarios");

      it("sin usuario elegido se ofrece todo", async () => {
        pintar(6);

        expect(await screen.findByRole("button", { name: "Descartar" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Crear orden" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Cambiar prioridad" })).toBeTruthy();
      });

      it("el responsable puede gestionar una incidencia abierta", async () => {
        setUsuarioId(1);
        pintar(6);

        expect(await screen.findByRole("button", { name: "Descartar" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Crear orden" })).toBeTruthy();
        expect(screen.getByRole("button", { name: "Cambiar prioridad" })).toBeTruthy();
      });

      it("el responsable puede reabrir una incidencia cerrada", async () => {
        setUsuarioId(1);
        pintar(8);

        expect(await screen.findByRole("button", { name: "Reabrir" })).toBeTruthy();
      });

      it("un técnico no puede descartar, crear orden ni cambiar la prioridad", async () => {
        setUsuarioId(2);
        pintar(6);

        await screen.findByRole("heading", { name: "Ruido en el motor" });
        await waitFor(() => expect(usuariosPedidos()).toBe(true));
        expect(screen.queryByRole("button", { name: "Descartar" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Crear orden" })).toBeNull();
        expect(screen.queryByRole("button", { name: "Cambiar prioridad" })).toBeNull();
      });

      it("un técnico no puede reabrir una incidencia cerrada", async () => {
        setUsuarioId(2);
        pintar(8);

        await screen.findByRole("heading", { name: "Cable pelado" });
        await waitFor(() => expect(usuariosPedidos()).toBe(true));
        expect(screen.queryByRole("button", { name: "Reabrir" })).toBeNull();
      });
    });
  });
});
