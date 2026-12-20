import { apiFetch } from "@/lib/api-client";
import type { Pagina } from "@/lib/paginacion";
import type { EntradaHistorial } from "@/modules/historial/types";
import type {
  FiltrosIncidencias,
  Incidencia,
  IncidenciaDetalle,
  NuevaIncidencia,
  PrioridadIncidencia,
} from "@/modules/incidencias/types";

export function listarIncidencias(filtros: FiltrosIncidencias = {}): Promise<Pagina<Incidencia>> {
  return apiFetch<Pagina<Incidencia>>("/incidencias", { params: filtros });
}

export function obtenerIncidencia(id: number): Promise<IncidenciaDetalle> {
  return apiFetch<IncidenciaDetalle>(`/incidencias/${id}`);
}

export function listarHistorialIncidencia(id: number): Promise<EntradaHistorial[]> {
  return apiFetch<EntradaHistorial[]>(`/incidencias/${id}/historial`);
}

export function crearIncidencia(datos: NuevaIncidencia): Promise<IncidenciaDetalle> {
  return apiFetch<IncidenciaDetalle>("/incidencias", { metodo: "POST", cuerpo: datos });
}

export function cambiarPrioridadIncidencia(
  id: number,
  prioridad: PrioridadIncidencia,
  comentario?: string,
): Promise<IncidenciaDetalle> {
  // Si no hay comentario, JSON.stringify descarta la clave y no viaja.
  return apiFetch<IncidenciaDetalle>(`/incidencias/${id}/prioridad`, {
    metodo: "POST",
    cuerpo: { prioridad, comentario },
  });
}

export function descartarIncidencia(id: number, comentario: string): Promise<IncidenciaDetalle> {
  return apiFetch<IncidenciaDetalle>(`/incidencias/${id}/descartar`, {
    metodo: "POST",
    cuerpo: { comentario },
  });
}

export function reabrirIncidencia(id: number, comentario: string): Promise<IncidenciaDetalle> {
  return apiFetch<IncidenciaDetalle>(`/incidencias/${id}/reabrir`, {
    metodo: "POST",
    cuerpo: { comentario },
  });
}
