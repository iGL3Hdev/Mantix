import { createFileRoute } from "@tanstack/react-router";

import { ListadoEquipos } from "@/modules/equipos/components/ListadoEquipos";

export const Route = createFileRoute("/app/equipos/")({
  head: () => ({ meta: [{ title: "Equipos · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-foreground">Equipos</h1>
      <ListadoEquipos />
    </div>
  );
}
