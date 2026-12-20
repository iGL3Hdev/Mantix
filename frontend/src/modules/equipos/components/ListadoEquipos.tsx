import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { CabeceraOrdenable } from "@/components/CabeceraOrdenable";
import { Paginador } from "@/components/Paginador";
import { aSort, type Orden } from "@/lib/paginacion";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatearFecha } from "@/lib/formato";
import { useEquipos } from "@/modules/equipos/hooks";
import type { EstadoEquipo, FiltrosEquipos } from "@/modules/equipos/types";
import { useUbicaciones } from "@/modules/ubicaciones/hooks";

const ETIQUETA_ESTADO: Record<EstadoEquipo, string> = {
  OPERATIVO: "Operativo",
  AVERIADO: "Averiado",
  BAJA: "Baja",
};

const CAMPO = "h-9 rounded-md border border-input bg-background px-3 text-sm";

export function ListadoEquipos() {
  const [estado, setEstado] = useState("");
  const [ubicacionId, setUbicacionId] = useState("");
  const [texto, setTexto] = useState("");
  const [numeroPagina, setNumeroPagina] = useState(0);
  const [orden, setOrden] = useState<Orden>({ campo: "codigo", sentido: "asc" });

  const filtros: FiltrosEquipos = {};
  if (estado !== "") filtros.estado = estado as EstadoEquipo;
  if (ubicacionId !== "") filtros.ubicacionId = Number(ubicacionId);
  if (texto !== "") filtros.q = texto;

  const hayFiltros = Object.keys(filtros).length > 0;

  // Cambiar un filtro o el orden devuelve a la primera página.
  function cambiarFiltro(poner: (valor: string) => void, valor: string) {
    poner(valor);
    setNumeroPagina(0);
  }

  function ordenarPor(campo: string) {
    setOrden((actual) => ({
      campo,
      sentido: actual.campo === campo && actual.sentido === "asc" ? "desc" : "asc",
    }));
    setNumeroPagina(0);
  }

  const {
    data: respuesta,
    isPending,
    isError,
  } = useEquipos({ ...filtros, page: numeroPagina, sort: aSort(orden) });
  const equipos = respuesta?.contenido;
  const { data: ubicaciones } = useUbicaciones();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Buscar"
          placeholder="Buscar por código o nombre"
          value={texto}
          onChange={(evento) => cambiarFiltro(setTexto, evento.target.value)}
          className={`${CAMPO} w-64`}
        />
        <select
          aria-label="Estado"
          value={estado}
          onChange={(evento) => cambiarFiltro(setEstado, evento.target.value)}
          className={CAMPO}
        >
          <option value="">Todos los estados</option>
          {Object.entries(ETIQUETA_ESTADO).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
        <select
          aria-label="Ubicación"
          value={ubicacionId}
          onChange={(evento) => cambiarFiltro(setUbicacionId, evento.target.value)}
          className={CAMPO}
        >
          <option value="">Todas las ubicaciones</option>
          {(ubicaciones ?? []).map((ubicacion) => (
            <option key={ubicacion.id} value={ubicacion.id}>
              {ubicacion.nombre}
            </option>
          ))}
        </select>
      </div>

      {isPending && <p className="text-sm text-muted-foreground">Cargando equipos…</p>}
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          No se han podido cargar los equipos.
        </p>
      )}
      {equipos?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {hayFiltros ? "No hay equipos con estos filtros." : "Todavía no hay equipos."}
        </p>
      )}
      {equipos !== undefined && equipos.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <CabeceraOrdenable
                campo="codigo"
                etiqueta="Código"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="nombre"
                etiqueta="Nombre"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <TableHead>Fabricante</TableHead>
              <TableHead>Ubicación</TableHead>
              <CabeceraOrdenable
                campo="estado"
                etiqueta="Estado"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="fechaAlta"
                etiqueta="Alta"
                orden={orden}
                onOrdenar={ordenarPor}
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {equipos.map((equipo) => (
              <TableRow key={equipo.id}>
                <TableCell className="font-medium">
                  <Link
                    to="/app/equipos/$equipoId"
                    params={{ equipoId: String(equipo.id) }}
                    className="hover:underline"
                  >
                    {equipo.codigo}
                  </Link>
                </TableCell>
                <TableCell>{equipo.nombre}</TableCell>
                <TableCell>{equipo.fabricante ?? "—"}</TableCell>
                <TableCell>{equipo.ubicacion.nombre}</TableCell>
                <TableCell>{ETIQUETA_ESTADO[equipo.estado]}</TableCell>
                <TableCell>{formatearFecha(equipo.fechaAlta)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {respuesta !== undefined && (
        <Paginador pagina={respuesta} unidad="equipos" onCambiar={setNumeroPagina} />
      )}
    </div>
  );
}
