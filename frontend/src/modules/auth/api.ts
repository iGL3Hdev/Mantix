import { apiFetch } from "@/lib/api-client";
import { setUsuarioId } from "@/lib/usuario-actual";
import type { Usuario } from "@/modules/usuarios/types";

export async function iniciarSesion(email: string, password: string): Promise<Usuario> {
  const usuario = await apiFetch<Usuario>("/auth/login", {
    metodo: "POST",
    cuerpo: { email, password },
  });
  setUsuarioId(usuario.id);
  return usuario;
}

export async function cerrarSesion(): Promise<void> {
  await apiFetch<void>("/auth/logout", { metodo: "POST" });
  setUsuarioId(null);
}

export function obtenerSesion(): Promise<Usuario> {
  return apiFetch<Usuario>("/auth/me");
}
