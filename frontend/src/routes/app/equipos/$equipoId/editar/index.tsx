import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { FormularioEquipo } from "@/modules/equipos/components/FormularioEquipo";
import { useEquipo } from "@/modules/equipos/hooks";

export const Route = createFileRoute("/app/equipos/$equipoId/editar/")({
  head: () => ({ meta: [{ title: "Editar equipo · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const { equipoId } = Route.useParams();
  const id = Number(equipoId);

  return (
    <div className="space-y-6">
      <Link
        to="/app/equipos/$equipoId"
        params={{ equipoId }}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver al equipo
      </Link>
      <h1 className="text-2xl font-semibold">Editar equipo</h1>
      {Number.isInteger(id) && id > 0 ? (
        <EdicionEquipo id={id} />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          El equipo no existe.
        </p>
      )}
    </div>
  );
}

// Aparte de Pagina para no llamar al hook con un id que no es válido.
function EdicionEquipo({ id }: { id: number }) {
  const navegar = useNavigate();
  const { data: equipo, isPending, isError } = useEquipo(id);

  if (isPending) return <p className="text-sm text-muted-foreground">Cargando equipo…</p>;
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        No se ha podido cargar el equipo.
      </p>
    );
  }
  // RN-14: un equipo de baja no se edita.
  if (equipo.estado === "BAJA") {
    return (
      <p role="alert" className="text-sm text-destructive">
        Un equipo de baja no se puede editar. Reactívalo primero.
      </p>
    );
  }
  return (
    <FormularioEquipo
      equipo={equipo}
      onGuardado={(guardado) =>
        navegar({ to: "/app/equipos/$equipoId", params: { equipoId: String(guardado.id) } })
      }
    />
  );
}
