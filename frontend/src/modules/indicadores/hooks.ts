import { useQuery } from "@tanstack/react-query";

import {
  listarEquiposConMasIncidencias,
  obtenerTiemposResolucion,
} from "@/modules/indicadores/api";

// Todo cuelga de la clave "indicadores". Son solo lectura y se piden al abrir la página.
export function useEquiposConMasIncidencias(limite?: number) {
  return useQuery({
    queryKey: ["indicadores", "equipos-con-mas-incidencias", limite],
    queryFn: () => listarEquiposConMasIncidencias(limite),
  });
}

export function useTiemposResolucion() {
  return useQuery({
    queryKey: ["indicadores", "tiempos-resolucion"],
    queryFn: obtenerTiemposResolucion,
  });
}
