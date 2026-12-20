import type { Paginacion } from "@/lib/paginacion";
export type PrioridadIncidencia = "BAJA" | "MEDIA" | "ALTA" | "CRITICA";
export type EstadoIncidencia = "ABIERTA" | "EN_CURSO" | "CERRADA" | "DESCARTADA";
export type EstadoOrden =
  "PENDIENTE" | "ASIGNADA" | "EN_CURSO" | "RESUELTA" | "CERRADA" | "CANCELADA";

export type Incidencia = {
  id: number;
  equipo: { id: number; codigo: string; nombre: string };
  titulo: string;
  descripcion: string;
  prioridad: PrioridadIncidencia;
  estado: EstadoIncidencia;
  reportadaPor: { id: number; nombre: string };
  fechaApertura: string;
  fechaCierre: string | null;
  ordenActivaId: number | null;
};

// Las órdenes de una incidencia, tal como las resume la API en el detalle.
export type OrdenResumen = {
  id: number;
  estado: EstadoOrden;
  tecnico: { id: number; nombre: string } | null;
  fechaCreacion: string;
};

export type IncidenciaDetalle = Incidencia & { ordenes: OrdenResumen[] };

export type FiltrosIncidencias = {
  estado?: EstadoIncidencia;
  prioridad?: PrioridadIncidencia;
  equipoId?: number;
} & Paginacion;

export type NuevaIncidencia = {
  equipoId: number;
  titulo: string;
  descripcion: string;
  prioridad: PrioridadIncidencia;
};
