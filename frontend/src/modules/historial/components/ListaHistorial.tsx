import { formatearFechaHora, legible } from "@/lib/formato";
import type { EntradaHistorial } from "@/modules/historial/types";

function describir(entrada: EntradaHistorial): string {
  const cambio = `${legible(entrada.valorAnterior)} → ${legible(entrada.valorNuevo)}`;
  switch (entrada.accion) {
    case "ALTA":
      return "Alta";
    case "CAMBIO_ESTADO":
      return `Estado: ${cambio}`;
    case "CAMBIO_PRIORIDAD":
      return `Prioridad: ${cambio}`;
    case "CAMBIO_TECNICO":
      return `Cambio de técnico`;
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
