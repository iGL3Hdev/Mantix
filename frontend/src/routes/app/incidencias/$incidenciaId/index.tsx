import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { DetalleIncidencia } from "@/modules/incidencias/components/DetalleIncidencia";

export const Route = createFileRoute("/app/incidencias/$incidenciaId/")({
  head: () => ({ meta: [{ title: "Incidencia · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const { incidenciaId } = Route.useParams();
  const id = Number(incidenciaId);

  return (
    <div className="space-y-6">
      <Link
        to="/app/incidencias"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a incidencias
      </Link>
      {Number.isInteger(id) && id > 0 ? (
        <DetalleIncidencia incidenciaId={id} />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          La incidencia no existe.
        </p>
      )}
    </div>
  );
}
