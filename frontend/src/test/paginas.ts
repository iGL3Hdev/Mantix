import type { Pagina } from "@/lib/paginacion";

// Envuelve una lista en la respuesta paginada de la API, para los mocks de los tests.
export function pagina<T>(contenido: T[], parcial: Partial<Pagina<T>> = {}): Pagina<T> {
  return {
    contenido,
    pagina: 0,
    tamano: 20,
    totalElementos: contenido.length,
    totalPaginas: 1,
    ...parcial,
  };
}
