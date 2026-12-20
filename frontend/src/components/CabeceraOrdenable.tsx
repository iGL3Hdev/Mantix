import { TableHead } from "@/components/ui/table";
import type { Orden } from "@/lib/paginacion";

type Props = {
  campo: string;
  etiqueta: string;
  orden: Orden;
  onOrdenar: (campo: string) => void;
};

// Cabecera de tabla que se pulsa para ordenar por su columna. aria-sort avisa del orden actual.
export function CabeceraOrdenable({ campo, etiqueta, orden, onOrdenar }: Props) {
  const activa = orden.campo === campo;
  const ariaSort = !activa ? "none" : orden.sentido === "asc" ? "ascending" : "descending";
  return (
    <TableHead aria-sort={ariaSort}>
      <button
        type="button"
        onClick={() => onOrdenar(campo)}
        className="font-medium hover:underline"
      >
        {etiqueta}
        {activa && <span aria-hidden="true">{orden.sentido === "asc" ? " ↑" : " ↓"}</span>}
      </button>
    </TableHead>
  );
}
