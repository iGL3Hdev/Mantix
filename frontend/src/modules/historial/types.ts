export type TipoEntidad = "EQUIPO" | "INCIDENCIA" | "ORDEN";

export type AccionHistorial = "ALTA" | "CAMBIO_ESTADO" | "CAMBIO_PRIORIDAD" | "CAMBIO_TECNICO";

export type EntradaHistorial = {
  id: number;
  tipoEntidad: TipoEntidad;
  entidadId: number;
  accion: AccionHistorial;
  valorAnterior: string | null;
  valorNuevo: string | null;
  origenId: number | null;
  usuario: { id: number; nombre: string };
  fecha: string;
  comentario: string | null;
};
