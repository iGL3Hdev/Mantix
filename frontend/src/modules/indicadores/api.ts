import { apiFetch } from "@/lib/api-client";
import type { EquipoConIncidencias, TiemposResolucion } from "@/modules/indicadores/types";

// Sin límite, la API usa el suyo (5). Un límite undefined no se manda.
export function listarEquiposConMasIncidencias(limite?: number): Promise<EquipoConIncidencias[]> {
  return apiFetch<EquipoConIncidencias[]>("/indicadores/equipos-con-mas-incidencias", {
    params: { limite },
  });
}

export function obtenerTiemposResolucion(): Promise<TiemposResolucion> {
  return apiFetch<TiemposResolucion>("/indicadores/tiempos-resolucion");
}
