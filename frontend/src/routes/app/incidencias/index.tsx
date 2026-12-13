import { Link, createFileRoute } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { ListadoIncidencias } from "@/modules/incidencias/components/ListadoIncidencias";

export const Route = createFileRoute("/app/incidencias/")({
  head: () => ({ meta: [{ title: "Incidencias · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-foreground">Incidencias</h1>
        <Button asChild>
          <Link to="/app/incidencias/nueva">Nueva incidencia</Link>
        </Button>
      </div>
      <ListadoIncidencias />
    </div>
  );
}
