import { apiFetch } from "@/lib/api-client";
import { Usuario } from "@/modules/usuarios/types";

export function listarUsuarios(): Promise<Usuario[]> {
  return apiFetch<Usuario[]>("/usuarios");
}
