import { useQuery } from "@tanstack/react-query";

import { listarHistorialOrden, listarOrdenes, obtenerOrden } from "@/modules/ordenes/api";
import type { FiltrosOrdenes } from "@/modules/ordenes/types";

// Todo cuelga de la clave "Ordenes" para poder refrescarlo junto.
export function useOrdenes(filtros: FiltrosOrdenes = {}) {
  return useQuery({
    queryKey: ["ordenes", filtros],
    queryFn: () => listarOrdenes(filtros),
  });
}

export function useOrden(id: number) {
  return useQuery({ queryKey: ["ordenes", id], queryFn: () => obtenerOrden(id) });
}

export function useHistorialOrden(id: number) {
  return useQuery({
    queryKey: ["ordenes", id, "historial"],
    queryFn: () => listarHistorialOrden(id),
  });
}
