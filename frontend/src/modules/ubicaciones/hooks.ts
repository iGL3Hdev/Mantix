import { useQuery } from "@tanstack/react-query";
import { listarUbicaciones } from "@/modules/ubicaciones/api";

const CINCO_MINUTOS = 5 * 60 * 1000;

// Las ubicaciones, como los usuarios, solo cambiaan con una migración de la base de datos.
export function useUbicaciones() {
  return useQuery({
    queryKey: ["ubicaciones"],
    queryFn: listarUbicaciones,
    staleTime: CINCO_MINUTOS,
  });
}
