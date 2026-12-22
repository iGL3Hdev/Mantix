import { Link } from "@tanstack/react-router";

import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useEquiposConMasIncidencias } from "@/modules/indicadores/hooks";

export function EquiposConMasIncidencias() {
  const { data: equipos, isPending, isError } = useEquiposConMasIncidencias();

  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold text-foreground">
        Equipos con más incidencias
      </h2>
      {isPending && <p className="text-sm text-muted-foreground">Cargando…</p>}
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          No se han podido cargar los equipos.
        </p>
      )}
      {equipos?.length === 0 && (
        <p className="text-sm text-muted-foreground">Todavía no hay incidencias.</p>
      )}
      {equipos !== undefined && equipos.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead className="text-right">Incidencias</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {equipos.map(({ equipo, incidencias }) => (
              <TableRow key={equipo.id}>
                <TableCell className="font-medium">
                  <Link
                    to="/app/equipos/$equipoId"
                    params={{ equipoId: String(equipo.id) }}
                    className="hover:underline"
                  >
                    {equipo.codigo}
                  </Link>
                </TableCell>
                <TableCell>{equipo.nombre}</TableCell>
                <TableCell className="text-right">{incidencias}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </section>
  );
}
