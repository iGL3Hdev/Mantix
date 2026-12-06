import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { DetalleEquipo } from "@/modules/equipos/components/DetalleEquipo";

export const Route = createFileRoute("/app/equipos/$equipoId/")({
  head: () => ({ meta: [{ title: "Equipo · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const { equipoId } = Route.useParams();
  const id = Number(equipoId);

  return (
    <div className="space-y-6">
      <Link
        to="/app/equipos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a equipos
      </Link>
      {Number.isInteger(id) && id > 0 ? (
        <DetalleEquipo equipoId={id} />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          El equipo no existe.
        </p>
      )}
    </div>
  );
}
