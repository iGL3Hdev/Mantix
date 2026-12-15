import { apiFetch } from "@/lib/api-client";
import type { EntradaHistorial } from "@/modules/historial/types";
import type { FiltrosOrdenes, Orden } from "@/modules/ordenes/types";

export function listarOrdenes(filtros: FiltrosOrdenes = {}): Promise<Orden[]> {
  return apiFetch<Orden[]>("/ordenes", { params: filtros });
}

export function obtenerOrden(id: number): Promise<Orden> {
  return apiFetch<Orden>(`/ordenes/${id}`);
}

export function listarHistorialOrden(id: number): Promise<EntradaHistorial[]> {
  return apiFetch<EntradaHistorial[]>(`/ordenes/${id}/historial`);
}
