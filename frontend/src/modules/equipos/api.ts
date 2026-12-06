import { apiFetch } from "@/lib/api-client";
import type { Equipo, FiltrosEquipos } from "@/modules/equipos/types";
import type { EntradaHistorial } from "@/modules/historial/types";

export function listarEquipos(filtros: FiltrosEquipos = {}): Promise<Equipo[]> {
  return apiFetch<Equipo[]>("/equipos", { params: filtros });
}

export function obtenerEquipo(id: number): Promise<Equipo> {
  return apiFetch<Equipo>(`/equipos/${id}`);
}

export function listarHistorialEquipo(id: number): Promise<EntradaHistorial[]> {
  return apiFetch<EntradaHistorial[]>(`/equipos/${id}/historial`);
}
