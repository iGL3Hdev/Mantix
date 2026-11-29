export type Perfil = "RESPONSABLE" | "TECNICO";

export type Usuario = {
  id: number;
  nombre: string;
  email: string;
  perfil: Perfil;
  activo: boolean;
};
