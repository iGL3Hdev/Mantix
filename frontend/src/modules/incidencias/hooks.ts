import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import {
  cambiarPrioridadIncidencia,
  crearIncidencia,
  descartarIncidencia,
  listarHistorialIncidencia,
  listarIncidencias,
  obtenerIncidencia,
  reabrirIncidencia,
} from "@/modules/incidencias/api";
import type {
  FiltrosIncidencias,
  IncidenciaDetalle,
  PrioridadIncidencia,
} from "@/modules/incidencias/types";

// Misma idea que en equipos: todo cuelga de la clave "incidencias" para poder refrescarlo junto.
export function useIncidencias(filtros: FiltrosIncidencias = {}) {
  return useQuery({
    queryKey: ["incidencias", filtros],
    queryFn: () => listarIncidencias(filtros),
    placeholderData: keepPreviousData,
  });
}

export function useIncidencia(id: number) {
  return useQuery({ queryKey: ["incidencias", id], queryFn: () => obtenerIncidencia(id) });
}

export function useHistorialIncidencia(id: number) {
  return useQuery({
    queryKey: ["incidencias", id, "historial"],
    queryFn: () => listarHistorialIncidencia(id),
  });
}

// Cualquier cambio en una incidencia puede cambiar el estado de su equipo (RN-10 y RN-11):
// hay que refrescar los dos.
function refrescarIncidenciasYEquipos(cliente: QueryClient) {
  return Promise.all([
    cliente.invalidateQueries({ queryKey: ["incidencias"] }),
    cliente.invalidateQueries({ queryKey: ["equipos"] }),
  ]);
}

export function useCrearIncidencia() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: crearIncidencia,
    onSuccess: () => refrescarIncidenciasYEquipos(cliente),
  });
}

type CambioPrioridad = {
  id: number;
  prioridad: PrioridadIncidencia;
  comentario?: string | undefined;
};

export function useCambiarPrioridadIncidencia() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, prioridad, comentario }: CambioPrioridad) =>
      cambiarPrioridadIncidencia(id, prioridad, comentario),
    onSuccess: () => refrescarIncidenciasYEquipos(cliente),
  });
}

type AccionConMotivo = { id: number; comentario: string };

// Descartar y reabrir son iguales por dentro: una petición con motivo y refrescar.
function useAccionConMotivo(
  accion: (id: number, comentario: string) => Promise<IncidenciaDetalle>,
) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: ({ id, comentario }: AccionConMotivo) => accion(id, comentario),
    onSuccess: () => refrescarIncidenciasYEquipos(cliente),
  });
}

export function useDescartarIncidencia() {
  return useAccionConMotivo(descartarIncidencia);
}

export function useReabrirIncidencia() {
  return useAccionConMotivo(reabrirIncidencia);
}
