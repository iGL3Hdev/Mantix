import { useUsuarioId } from "@/lib/usuario-actual";
import { useUsuarios } from "@/modules/usuarios/hooks";

// Qué acciones se le ofrecen a quien está usando la aplicación. La API es la que decide de verdad
// (RN-05 y RN-06); esto solo evita enseñar botones que acabarían en un error.
export type Permisos = {
  // Acciones reservadas al responsable (RN-05): alta y edición de equipos, bajas, descartar…
  puedeGestionar: boolean;
  // Empezar y resolver una orden: solo su técnico asignado (RN-06).
  puedeEjecutar: (tecnicoAsignadoId: number | null | undefined) => boolean;
};

export function usePermisos(): Permisos {
  const id = useUsuarioId();
  const { data: usuarios } = useUsuarios();

  // Sin usuario elegido no se esconde nada: al pulsar, la interfaz pedirá elegir uno.
  if (id === null) return { puedeGestionar: true, puedeEjecutar: () => true };

  // Hay usuario, pero aún no sabemos qué perfil tiene: no se ofrece nada para que no parpadee.
  if (usuarios === undefined) return { puedeGestionar: false, puedeEjecutar: () => false };

  const usuario = usuarios.find((candidato) => candidato.id === id);
  // El guardado ya no existe: se trata igual que si no hubiera elegido ninguno.
  if (usuario === undefined) return { puedeGestionar: true, puedeEjecutar: () => true };

  return {
    puedeGestionar: usuario.perfil === "RESPONSABLE",
    puedeEjecutar: (tecnicoAsignadoId) =>
      usuario.perfil === "TECNICO" && usuario.id === tecnicoAsignadoId,
  };
}
