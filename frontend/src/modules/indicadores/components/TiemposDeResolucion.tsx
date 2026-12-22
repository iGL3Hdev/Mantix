import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ETIQUETA_PRIORIDAD } from "@/modules/incidencias/etiquetas";
import { useTiemposResolucion } from "@/modules/indicadores/hooks";

// Horas con coma decimal ("5,3 h"); un guion donde no hay dato.
function horas(valor: number | null): string {
  return valor === null ? "—" : `${valor.toLocaleString("es-ES")} h`;
}

export function TiemposDeResolucion() {
  const { data: tiempos, isPending, isError } = useTiemposResolucion();

  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-foreground">Tiempos de resolución</h2>
      {isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          No se han podido cargar los tiempos.
        </p>
      )}
      {tiempos?.cerradas === 0 && (
        <p className="text-sm text-muted-foreground">Todavía no hay incidencias cerradas.</p>
      )}
      {tiempos !== undefined && tiempos.cerradas > 0 && (
        <>
          <p className="text-sm text-foreground">
            {`${tiempos.cerradas} ${tiempos.cerradas === 1 ? "incidencia cerrada" : "incidencias cerradas"} · media de ${horas(tiempos.mediaHoras)}`}
          </p>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Prioridad</TableHead>
                <TableHead className="text-right">Cerradas</TableHead>
                <TableHead className="text-right">Media</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {tiempos.porPrioridad.map((fila) => (
                <TableRow key={fila.prioridad}>
                  <TableCell className="font-medium">
                    {ETIQUETA_PRIORIDAD[fila.prioridad]}
                  </TableCell>
                  <TableCell className="text-right">{fila.cerradas}</TableCell>
                  <TableCell className="text-right">{horas(fila.mediaHoras)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </>
      )}
    </section>
  );
}
