import { setUsuarioId } from "@/lib/usuario-actual";
import { useUsuarioActual, useUsuarios } from "@/modules/usuarios/hooks";
import type { Perfil } from "@/modules/usuarios/types";

const ETIQUETA_PERFIL: Record<Perfil, string> = {
  RESPONSABLE: "Responsable",
  TECNICO: "Técnico",
};

export function SelectorUsuario() {
  const { data, isError } = useUsuarios();
  const actual = useUsuarioActual();

  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        No se han podido cargar los usuarios.
      </p>
    );
  }

  const activos = (data ?? []).filter((usuario) => usuario.activo);

  return (
    <select
      aria-label="Usuario"
      value={actual?.id ?? ""}
      onChange={(evento) =>
        setUsuarioId(evento.target.value === "" ? null : Number(evento.target.value))
      }
      className="h-9 rounded-md border border-input bg-background px-3 text-sm"
    >
      <option value="">Elige usuario</option>
      {activos.map((usuario) => (
        <option key={usuario.id} value={usuario.id}>
          {usuario.nombre} ({ETIQUETA_PERFIL[usuario.perfil]})
        </option>
      ))}
    </select>
  );
}
