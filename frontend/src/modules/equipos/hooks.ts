import { useQuery } from "@tanstack/react-query";

import { listarEquipos, listarHistorialEquipo, obtenerEquipo } from "@/modules/equipos/api";
import type { FiltrosEquipos } from "@/modules/equipos/types";

// Los filtros van en la clave: cada combinación se guarda aparte y, al cambiarlos, se vuelve a pedir.
export function useEquipos(filtros: FiltrosEquipos = {}) {
  return useQuery({ queryKey: ["equipos", filtros], queryFn: () => listarEquipos(filtros) });
}

export function useEquipo(id: number) {
  return useQuery({ queryKey: ["equipos", id], queryFn: () => obtenerEquipo(id) });
}

export function useHistorialEquipo(id: number) {
  return useQuery({
    queryKey: ["equipos", id, "historial"],
    queryFn: () => listarHistorialEquipo(id),
  });
}
