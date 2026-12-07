import { ApiError } from "@/lib/api-client";

// El texto que se le enseña a la persona cuando una petición a la API falla.
export function mensajeDeError(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.codigo === "USUARIO_NO_IDENTIFICADO") {
      return "Elige un usuario en la cabecera antes de hacer cambios.";
    }
    return error.message;
  }
  return "No se ha podido completar la acción.";
}
