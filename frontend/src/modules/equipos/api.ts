import type { Pagina } from "@/lib/paginacion";
import { apiFetch } from "@/lib/api-client";
import type { Equipo, FiltrosEquipos, NuevoEquipo } from "@/modules/equipos/types";
import type { EntradaHistorial } from "@/modules/historial/types";
import type { DatosEquipo } from "@/modules/equipos/types";

export function listarEquipos(filtros: FiltrosEquipos = {}): Promise<Pagina<Equipo>> {
  return apiFetch<Pagina<Equipo>>("/equipos", { params: filtros });
}

// Para los desplegables, que necesitan la lista entera: pide la página más grande que admite la API.
export async function listarTodosLosEquipos(): Promise<Equipo[]> {
  const respuesta = await listarEquipos({ size: 100 });
  return respuesta.contenido;
}

export function obtenerEquipo(id: number): Promise<Equipo> {
  return apiFetch<Equipo>(`/equipos/${id}`);
}

export function listarHistorialEquipo(id: number): Promise<EntradaHistorial[]> {
  return apiFetch<EntradaHistorial[]>(`/equipos/${id}/historial`);
}

export function darDeBajaEquipo(id: number, comentario: string): Promise<Equipo> {
  return apiFetch<Equipo>(`/equipos/${id}/baja`, { metodo: "POST", cuerpo: { comentario } });
}

export function reactivarEquipo(id: number, comentario: string): Promise<Equipo> {
  return apiFetch<Equipo>(`/equipos/${id}/reactivar`, { metodo: "POST", cuerpo: { comentario } });
}

export function crearEquipo(datos: NuevoEquipo): Promise<Equipo> {
  return apiFetch<Equipo>("/equipos", { metodo: "POST", cuerpo: datos });
}

export function actualizarEquipo(id: number, datos: DatosEquipo): Promise<Equipo> {
  return apiFetch<Equipo>(`/equipos/${id}`, { metodo: "PUT", cuerpo: datos });
}
