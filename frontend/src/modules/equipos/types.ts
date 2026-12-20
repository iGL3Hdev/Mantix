import type { Paginacion } from "@/lib/paginacion";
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
} & Paginacion;

export type NuevoEquipo = {
  codigo: string;
  nombre: string;
  ubicacionId: number;
  fabricante?: string | undefined;
  modelo?: string | undefined;
  numeroSerie?: string | undefined;
};

export type DatosEquipo = Omit<NuevoEquipo, "codigo">;
