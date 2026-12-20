import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from "@tanstack/react-query";

import {
  crearOrden,
  listarHistorialOrden,
  listarOrdenes,
  obtenerOrden,
} from "@/modules/ordenes/api";
import type { FiltrosOrdenes, Orden } from "@/modules/ordenes/types";

// Todo cuelga de la clave "ordenes" para poder refrescarlo junto.
export function useOrdenes(filtros: FiltrosOrdenes = {}) {
  return useQuery({
    queryKey: ["ordenes", filtros],
    queryFn: () => listarOrdenes(filtros),
    placeholderData: keepPreviousData,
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

// Una orden nueva o un cambio de su estado mueven a su incidencia (RN-18) y, al validar, también
// a su equipo (RN-11): hay que refrescar las tres cosas.
function refrescarTodo(cliente: QueryClient) {
  return Promise.all([
    cliente.invalidateQueries({ queryKey: ["ordenes"] }),
    cliente.invalidateQueries({ queryKey: ["incidencias"] }),
    cliente.invalidateQueries({ queryKey: ["equipos"] }),
  ]);
}

export function useCrearOrden() {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: crearOrden,
    onSuccess: () => refrescarTodo(cliente),
  });
}

// La base de todas las acciones de estado: ejecuta una llamada y, si sale bien, refresca todo.
export function useAccionOrden<Variables = void>(accion: (variables: Variables) => Promise<Orden>) {
  const cliente = useQueryClient();
  return useMutation({
    mutationFn: accion,
    onSuccess: () => refrescarTodo(cliente),
  });
}
