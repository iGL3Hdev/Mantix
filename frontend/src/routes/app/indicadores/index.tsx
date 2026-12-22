import { createFileRoute } from "@tanstack/react-router";

import { EquiposConMasIncidencias } from "@/modules/indicadores/components/EquiposConMasIncidencias";
import { TiemposDeResolucion } from "@/modules/indicadores/components/TiemposDeResolucion";

export const Route = createFileRoute("/app/indicadores/")({
  head: () => ({ meta: [{ title: "Indicadores · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  return (
    <div className="space-y-8">
      <h1 className="font-display text-2xl font-semibold text-foreground">Indicadores</h1>
      <div className="grid gap-8 lg:grid-cols-2">
        <EquiposConMasIncidencias />
        <TiemposDeResolucion />
      </div>
    </div>
  );
}
