import { createFileRoute } from "@tanstack/react-router";

import { ListadoOrdenes } from "@/modules/ordenes/components/ListadoOrdenes";

export const Route = createFileRoute("/app/ordenes/")({
  head: () => ({ meta: [{ title: "Órdenes · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-semibold text-foreground">Órdenes</h1>
      <ListadoOrdenes />
    </div>
  );
}
