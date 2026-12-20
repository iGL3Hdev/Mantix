import { apiFetch } from "@/lib/api-client";
import type { Pagina } from "@/lib/paginacion";
import type { EntradaHistorial } from "@/modules/historial/types";
import type { FiltrosOrdenes, NuevaOrden, Orden } from "@/modules/ordenes/types";

export function listarOrdenes(filtros: FiltrosOrdenes = {}): Promise<Pagina<Orden>> {
  return apiFetch<Pagina<Orden>>("/ordenes", { params: filtros });
}

export function obtenerOrden(id: number): Promise<Orden> {
  return apiFetch<Orden>(`/ordenes/${id}`);
}

export function listarHistorialOrden(id: number): Promise<EntradaHistorial[]> {
  return apiFetch<EntradaHistorial[]>(`/ordenes/${id}/historial`);
}

export function crearOrden(datos: NuevaOrden): Promise<Orden> {
  return apiFetch<Orden>("/ordenes", { metodo: "POST", cuerpo: datos });
}

function accionSobreOrden(id: number, accion: string, cuerpo?: unknown): Promise<Orden> {
  return apiFetch<Orden>(`/ordenes/${id}/${accion}`, { metodo: "POST", cuerpo });
}

export function asignarOrden(id: number, tecnicoId: number): Promise<Orden> {
  return accionSobreOrden(id, "asignar", { tecnicoId });
}

export function reasignarOrden(id: number, tecnicoId: number): Promise<Orden> {
  return accionSobreOrden(id, "reasignar", { tecnicoId });
}

export function empezarOrden(id: number): Promise<Orden> {
  return accionSobreOrden(id, "empezar");
}

export function resolverOrden(id: number, resolucion: string): Promise<Orden> {
  return accionSobreOrden(id, "resolver", { resolucion });
}

export function validarOrden(id: number): Promise<Orden> {
  return accionSobreOrden(id, "validar");
}

export function rechazarOrden(id: number, comentario: string): Promise<Orden> {
  return accionSobreOrden(id, "rechazar", { comentario });
}

export function cancelarOrden(id: number, comentario: string): Promise<Orden> {
  return accionSobreOrden(id, "cancelar", { comentario });
}
