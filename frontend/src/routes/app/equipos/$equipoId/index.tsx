import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { Button } from "@/components/ui/button";
import { DetalleEquipo } from "@/modules/equipos/components/DetalleEquipo";
import { useEquipo } from "@/modules/equipos/hooks";
import { usePermisos } from "@/modules/usuarios/permisos";

export const Route = createFileRoute("/app/equipos/$equipoId/")({
  head: () => ({ meta: [{ title: "Equipo · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const { equipoId } = Route.useParams();
  const id = Number(equipoId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Link
          to="/app/equipos"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" />
          Volver a equipos
        </Link>
        {Number.isInteger(id) && id > 0 && <EnlaceEditar id={id} />}
      </div>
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

// Lee el equipo de la caché (es la misma consulta que la ficha) para ocultar el botón si está de baja.
function EnlaceEditar({ id }: { id: number }) {
  const { data: equipo } = useEquipo(id);
  const { puedeGestionar } = usePermisos();
  if (!puedeGestionar || equipo === undefined || equipo.estado === "BAJA") return null;
  return (
    <Button asChild>
      <Link to="/app/equipos/$equipoId/editar" params={{ equipoId: String(id) }}>
        Editar
      </Link>
    </Button>
  );
}
