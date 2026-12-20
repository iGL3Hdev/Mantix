import { Link, createFileRoute } from "@tanstack/react-router";

import { Button } from "@/components/ui/button";
import { ListadoEquipos } from "@/modules/equipos/components/ListadoEquipos";
import { usePermisos } from "@/modules/usuarios/permisos";

export const Route = createFileRoute("/app/equipos/")({
  head: () => ({ meta: [{ title: "Equipos · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const { puedeGestionar } = usePermisos();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-semibold text-foreground">Equipos</h1>
        {puedeGestionar && (
          <Button asChild>
            <Link to="/app/equipos/nuevo">Nuevo equipo</Link>
          </Button>
        )}
      </div>
      <ListadoEquipos />
    </div>
  );
}
