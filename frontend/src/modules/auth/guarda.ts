import { redirect } from "@tanstack/react-router";

import { ApiError } from "@/lib/api-client";
import { getUsuarioId, setUsuarioId } from "@/lib/usuario-actual";
import { obtenerSesion } from "@/modules/auth/api";

// Guarda de /app: si ya sabemos quién es, adelante; si no (p. ej. tras recargar la página), se
// pregunta al servidor por la sesión de la cookie. Sin sesión, a /login.
export async function exigirSesion(): Promise<void> {
  if (getUsuarioId() !== null) return;
  try {
    const usuario = await obtenerSesion();
    setUsuarioId(usuario.id);
  } catch (error) {
    if (error instanceof ApiError && error.estado === 401) {
      throw redirect({ to: "/login" });
    }
    throw error;
  }
}
