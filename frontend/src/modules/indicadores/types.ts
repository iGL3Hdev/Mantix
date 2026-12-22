import type { PrioridadIncidencia } from "@/modules/incidencias/types";

export type EquipoConIncidencias = {
  equipo: { id: number; codigo: string; nombre: string };
  incidencias: number;
};

export type TiempoPorPrioridad = {
  prioridad: PrioridadIncidencia;
  cerradas: number;
  // null cuando no hay ninguna incidencia cerrada de esa prioridad.
  mediaHoras: number | null;
};

export type TiemposResolucion = {
  cerradas: number;
  mediaHoras: number | null;
  porPrioridad: TiempoPorPrioridad[];
};
