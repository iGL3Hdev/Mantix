import { formatearFechaHora } from "@/lib/formato";
import { ListaHistorial } from "@/modules/historial/components/ListaHistorial";
import { ETIQUETA_ESTADO_ORDEN } from "@/modules/ordenes/etiquetas";
import { useHistorialOrden, useOrden } from "@/modules/ordenes/hooks";

function fechaOGuion(fecha: string | null) {
  return fecha === null ? "—" : formatearFechaHora(fecha);
}

export function DetalleOrden({ ordenId }: { ordenId: number }) {
  const { data: orden, isPending, isError } = useOrden(ordenId);
  const { data: historial } = useHistorialOrden(ordenId);

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Cargando orden…</p>;
  }
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        No se ha podido cargar la orden.
      </p>
    );
  }

  const ficha: [string, string][] = [
    ["Incidencia", orden.incidencia.titulo],
    ["Equipo", `${orden.equipo.codigo} · ${orden.equipo.nombre}`],
    ["Estado", ETIQUETA_ESTADO_ORDEN[orden.estado]],
    ["Técnico", orden.tecnico?.nombre ?? "Sin asignar"],
    ["Creada por", orden.creadaPor.nombre],
    ["Creación", formatearFechaHora(orden.fechaCreacion)],
    ["Inicio", fechaOGuion(orden.fechaInicio)],
    ["Fin", fechaOGuion(orden.fechaFin)],
    ["Descripción", orden.descripcion],
    ["Resolución", orden.resolucion ?? "—"],
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">
          {`Orden ${orden.id}`}
        </h1>
        <dl className="grid max-w-xl grid-cols-[10rem_1fr] gap-x-4 gap-y-2 text-sm">
          {ficha.map(([termino, valor]) => (
            <div key={termino} className="contents">
              <dt className="text-muted-foreground">{termino}</dt>
              <dd className="whitespace-pre-line text-foreground">{valor}</dd>
            </div>
          ))}
        </dl>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">Historial</h2>
        {historial !== undefined && <ListaHistorial entradas={historial} />}
      </section>
    </div>
  );
}
