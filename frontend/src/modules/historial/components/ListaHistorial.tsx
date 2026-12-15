import type { ReactNode } from "react";

import { formatearFechaHora, legible } from "@/lib/formato";
import type { EntradaHistorial } from "@/modules/historial/types";
import { useUsuarios } from "@/modules/usuarios/hooks";

// El historial guarda el id del técnico; aquí se convierte en su nombre. Solo los cambios de
// técnico montan este componente, así que solo ellos piden la lista de usuarios.
function NombreUsuario({ id }: { id: string | null }) {
  const { data: usuarios } = useUsuarios();
  if (id === null) return <>-</>;
  const usuario = usuarios?.find((candidato) => candidato.id === Number(id));
  return <>{usuario?.nombre ?? `Usuario ${id}`}</>;
}

function describir(entrada: EntradaHistorial): ReactNode {
  const cambio = `${legible(entrada.valorAnterior)} → ${legible(entrada.valorNuevo)}`;
  switch (entrada.accion) {
    case "ALTA":
      return "Alta";
    case "CAMBIO_ESTADO":
      return `Estado: ${cambio}`;
    case "CAMBIO_PRIORIDAD":
      return `Prioridad: ${cambio}`;
    case "CAMBIO_TECNICO":
      return (
        <>
          Técnico: <NombreUsuario id={entrada.valorAnterior} /> →{" "}
          <NombreUsuario id={entrada.valorNuevo} />
        </>
      );
  }
}

export function ListaHistorial({ entradas }: { entradas: EntradaHistorial[] }) {
  return (
    <ul aria-label="Historial" className="space-y-3">
      {entradas.map((entrada) => (
        <li key={entrada.id} className="rounded-md border border-border p-3 text-sm">
          <p className="font-medium text-foreground">{describir(entrada)}</p>
          <p className="text-muted-foreground">
            {formatearFechaHora(entrada.fecha)} · {entrada.usuario.nombre}
          </p>
          {entrada.comentario !== null && <p className="mt-1">{entrada.comentario}</p>}
        </li>
      ))}
    </ul>
  );
}
