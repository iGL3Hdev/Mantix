import { formatearFecha, legible } from "@/lib/formato";
import { useEquipo, useHistorialEquipo } from "@/modules/equipos/hooks";
import { ListaHistorial } from "@/modules/historial/components/ListaHistorial";

export function DetalleEquipo({ equipoId }: { equipoId: number }) {
  const { data: equipo, isPending, isError } = useEquipo(equipoId);
  const { data: historial } = useHistorialEquipo(equipoId);

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Cargando equipo…</p>;
  }
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        No se ha podido cargar el equipo.
      </p>
    );
  }

  const ficha: [string, string][] = [
    ["Código", equipo.codigo],
    ["Estado", legible(equipo.estado)],
    ["Ubicación", equipo.ubicacion.nombre],
    ["Fabricante", equipo.fabricante ?? "—"],
    ["Modelo", equipo.modelo ?? "—"],
    ["Número de serie", equipo.numeroSerie ?? "—"],
    ["Fecha de alta", formatearFecha(equipo.fechaAlta)],
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">{equipo.nombre}</h1>
        <dl className="grid max-w-xl grid-cols-[10rem_1fr] gap-x-4 gap-y-2 text-sm">
          {ficha.map(([termino, valor]) => (
            <div key={termino} className="contents">
              <dt className="text-muted-foreground">{termino}</dt>
              <dd className="text-foreground">{valor}</dd>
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
