// La forma de la respuesta de los listados paginados de la API.
export type Pagina<T> = {
  contenido: T[];
  pagina: number;
  tamano: number;
  totalElementos: number;
  totalPaginas: number;
};

// Parámetros de paginación y orden que aceptan los listados. `sort` es «campo» o «campo,asc|desc».
export type Paginacion = {
  page?: number;
  size?: number;
  sort?: string;
};

export type Orden = { campo: string; sentido: "asc" | "desc" };

// El valor del parámetro `sort` de la API: «campo,asc» o «campo,desc».
export function aSort(orden: Orden): string {
  return `${orden.campo},${orden.sentido}`;
}
