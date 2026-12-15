import type { EstadoOrden } from "@/modules/incidencias/types";

export const ETIQUETA_ESTADO_ORDEN: Record<EstadoOrden, string> = {
  PENDIENTE: "Pendiente",
  ASIGNADA: "Asignada",
  EN_CURSO: "En curso",
  RESUELTA: "Resuelta",
  CERRADA: "Cerrada",
  CANCELADA: "Cancelada",
};
