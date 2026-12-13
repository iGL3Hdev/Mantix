import type { EstadoIncidencia, PrioridadIncidencia } from "@/modules/incidencias/types";

export const ETIQUETA_ESTADO_INCIDENCIA: Record<EstadoIncidencia, string> = {
  ABIERTA: "Abierta",
  EN_CURSO: "En curso",
  CERRADA: "Cerrada",
  DESCARTADA: "Descartada",
};

export const ETIQUETA_PRIORIDAD: Record<PrioridadIncidencia, string> = {
  BAJA: "Baja",
  MEDIA: "Media",
  ALTA: "Alta",
  CRITICA: "Crítica",
};
