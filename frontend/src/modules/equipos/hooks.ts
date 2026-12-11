import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import {
  crearEquipo,
  actualizarEquipo,
  darDeBajaEquipo,
  listarEquipos,
  listarHistorialEquipo,
  obtenerEquipo,
  reactivarEquipo,
} from "@/modules/equipos/api";
import type { DatosEquipo, Equipo, FiltrosEquipos } from "@/modules/equipos/types";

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

type AccionConMotivo = { id: number; comentario: string };

// Baja y reactivación son iguales por dentro: una petición con motivo y, al terminar, refrescar
// todo lo que cuelga de "equipos" (listado, ficha e historial).
function useAccionConMotivo(accion: (id: number, comentario: string) => Promise<Equipo>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, comentario }: AccionConMotivo) => accion(id, comentario),
    onSuccess: () => cliente.invalidateQueries({ queryKey: ["equipos"] }),
  });
}

export function useDarDeBajaEquipo() {
  return useAccionConMotivo(darDeBajaEquipo);
}

export function useReactivarEquipo() {
  return useAccionConMotivo(reactivarEquipo);
}

export function useCrearEquipo() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: crearEquipo,
    onSuccess: () => cliente.invalidateQueries({ queryKey: ["equipos"] }),
  });
}

export function useActualizarEquipo() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, datos }: { id: number; datos: DatosEquipo }) => actualizarEquipo(id, datos),
    onSuccess: () => cliente.invalidateQueries({ queryKey: ["equipos"] }),
  });
}
