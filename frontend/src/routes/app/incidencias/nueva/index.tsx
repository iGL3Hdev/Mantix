import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { FormularioIncidencia } from "@/modules/incidencias/components/FormularioIncidencia";

export const Route = createFileRoute("/app/incidencias/nueva/")({
  head: () => ({ meta: [{ title: "Nueva incidencia · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const navegar = useNavigate();

  return (
    <div className="space-y-6">
      <Link
        to="/app/incidencias"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a incidencias
      </Link>
      <h1 className="font-display text-2xl font-semibold text-foreground">Nueva incidencia</h1>
      <FormularioIncidencia
        onGuardado={(incidencia) =>
          navegar({
            to: "/app/incidencias/$incidenciaId",
            params: { incidenciaId: String(incidencia.id) },
          })
        }
      />
    </div>
  );
}
