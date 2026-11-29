import { useQuery } from "@tanstack/react-query";

import { useUsuarioId } from "@/lib/usuario-actual";
import { listarUsuarios } from "@/modules/usuarios/api";
import type { Usuario } from "@/modules/usuarios/types";

const CINCO_MINUTOS = 5 * 60 * 1000;

// Los usuarios solo cambian con una migraci´no de la base de datos: no hace falta pedirlos a cada rato.

export function useUsuarios() {
  return useQuery({ queryKey: ["usuarios"], queryFn: listarUsuarios, staleTime: CINCO_MINUTOS });
}

// El usuario que hace las acciones: el elegido en el selector, si ya ha llegado la lista y sigue existiendo.
export function useUsuarioActual(): Usuario | undefined {
  const id = useUsuarioId();
  const { data } = useUsuarios();
  return data?.find((usuario) => usuario.id === id);
}
