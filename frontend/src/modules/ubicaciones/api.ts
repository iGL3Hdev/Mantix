import { apiFetch } from "@/lib/api-client";
import type { Ubicacion } from "@/modules/ubicaciones/types";

export function listarUbicaciones(): Promise<Ubicacion[]> {
  return apiFetch<Ubicacion[]>("/ubicaciones");
}
