import { Link, createFileRoute } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";

import { DetalleOrden } from "@/modules/ordenes/components/DetalleOrden";

export const Route = createFileRoute("/app/ordenes/$ordenId/")({
  head: () => ({ meta: [{ title: "Orden · Mantix" }] }),
  component: Pagina,
});

function Pagina() {
  const { ordenId } = Route.useParams();
  const id = Number(ordenId);

  return (
    <div className="space-y-6">
      <Link
        to="/app/ordenes"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        Volver a órdenes
      </Link>
      {Number.isInteger(id) && id > 0 ? (
        <DetalleOrden ordenId={id} />
      ) : (
        <p role="alert" className="text-sm text-destructive">
          La orden no existe.
        </p>
      )}
    </div>
  );
}
