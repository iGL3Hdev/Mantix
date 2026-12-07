import { Link, createFileRoute, useNavigate } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { FormularioEquipo } from "@/modules/equipos/components/FormularioEquipo";

export const Route = createFileRoute("/app/equipos/nuevo/")({
  head: () => ({ meta: [{ title: "Nuevo equipo · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const navegar = useNavigate();

  return (
    <div className="space-y-6">
      <Link
        to="/app/equipos"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a equipos
      </Link>
      <h1 className="font-display text-2xl font-semibold text-foreground">Nuevo equipo</h1>
      <FormularioEquipo
        onGuardado={(equipo) =>
          navegar({ to: "/app/equipos/$equipoId", params: { equipoId: String(equipo.id) } })
        }
      />
    </div>
  );
}
