import type { Paginacion } from "@/lib/paginacion";
import { apiFetch } from "@/lib/api-client";
import type { EstadoOrden } from "@/modules/incidencias/types";

export type Orden = {
  id: number;
  incidencia: { id: number; titulo: string };
  equipo: { id: number; codigo: string; nombre: string };
  descripcion: string;
  resolucion: string | null;
  estado: EstadoOrden;
  creadaPor: { id: number; nombre: string };
  tecnico: { id: number; nombre: string } | null;
  fechaCreacion: string;
  fechaInicio: string | null;
  fechaFin: string | null;
};

export type FiltrosOrdenes = {
  estado?: EstadoOrden;
  tecnicoId?: number;
  incidenciaId?: number;
} & Paginacion;

export type NuevaOrden = {
  incidenciaId: number;
  descripcion: string;
  tecnicoId?: number | undefined;
};

export function crearOrden(datos: NuevaOrden): Promise<Orden> {
  return apiFetch<Orden>("/ordenes", { metodo: "POST", cuerpo: datos });
}
