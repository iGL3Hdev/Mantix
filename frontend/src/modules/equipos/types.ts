export type EstadoEquipo = "OPERATIVO" | "AVERIADO" | "BAJA";

export type Equipo = {
  id: number;
  codigo: string;
  nombre: string;
  fabricante: string | null;
  modelo: string | null;
  numeroSerie: string | null;
  ubicacion: { id: number; nombre: string };
  estado: EstadoEquipo;
  fechaAlta: string;
};

export type FiltrosEquipos = {
  estado?: EstadoEquipo;
  ubicacionId?: number;
  q?: string;
};
