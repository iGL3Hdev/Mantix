import { Button } from "@/components/ui/button";
import type { Pagina } from "@/lib/paginacion";

type Props = {
  pagina: Pagina<unknown>;
  // Lo que se cuenta, en plural: «equipos», «incidencias»…
  unidad: string;
  onCambiar: (pagina: number) => void;
};

export function Paginador({ pagina, unidad, onCambiar }: Props) {
  if (pagina.totalElementos === 0) return null;
  const actual = pagina.pagina + 1;
  return (
    <nav aria-label="Paginación" className="flex items-center justify-between gap-3 text-sm">
      <p className="text-muted-foreground">
        {`Página ${actual} de ${pagina.totalPaginas} · ${pagina.totalElementos} ${unidad}`}
      </p>
      <div className="flex gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={actual <= 1}
          onClick={() => onCambiar(pagina.pagina - 1)}
        >
          Anterior
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={actual >= pagina.totalPaginas}
          onClick={() => onCambiar(pagina.pagina + 1)}
        >
          Siguiente
        </Button>
      </div>
    </nav>
  );
}
