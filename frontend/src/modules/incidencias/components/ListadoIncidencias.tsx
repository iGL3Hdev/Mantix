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
import { formatearFechaHora } from "@/lib/formato";
import { useTodosLosEquipos } from "@/modules/equipos/hooks";
import { ETIQUETA_ESTADO_INCIDENCIA, ETIQUETA_PRIORIDAD } from "@/modules/incidencias/etiquetas";
import { useIncidencias } from "@/modules/incidencias/hooks";
import type {
  EstadoIncidencia,
  FiltrosIncidencias,
  PrioridadIncidencia,
} from "@/modules/incidencias/types";

const CAMPO = "h-9 rounded-md border border-input bg-background px-3 text-sm";

export function ListadoIncidencias() {
  const [estado, setEstado] = useState("");
  const [prioridad, setPrioridad] = useState("");
  const [equipoId, setEquipoId] = useState("");
  const [numeroPagina, setNumeroPagina] = useState(0);
  const [orden, setOrden] = useState<Orden>({ campo: "fechaApertura", sentido: "desc" });

  const filtros: FiltrosIncidencias = {};
  if (estado !== "") filtros.estado = estado as EstadoIncidencia;
  if (prioridad !== "") filtros.prioridad = prioridad as PrioridadIncidencia;
  if (equipoId !== "") filtros.equipoId = Number(equipoId);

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
  } = useIncidencias({ ...filtros, page: numeroPagina, sort: aSort(orden) });
  const incidencias = respuesta?.contenido;
  const { data: equipos } = useTodosLosEquipos();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <select
          aria-label="Estado"
          value={estado}
          onChange={(evento) => cambiarFiltro(setEstado, evento.target.value)}
          className={CAMPO}
        >
          <option value="">Todos los estados</option>
          {Object.entries(ETIQUETA_ESTADO_INCIDENCIA).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
        <select
          aria-label="Prioridad"
          value={prioridad}
          onChange={(evento) => cambiarFiltro(setPrioridad, evento.target.value)}
          className={CAMPO}
        >
          <option value="">Todas las prioridades</option>
          {Object.entries(ETIQUETA_PRIORIDAD).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
        <select
          aria-label="Equipo"
          value={equipoId}
          onChange={(evento) => cambiarFiltro(setEquipoId, evento.target.value)}
          className={CAMPO}
        >
          <option value="">Todos los equipos</option>
          {(equipos ?? []).map((equipo) => (
            <option key={equipo.id} value={equipo.id}>
              {equipo.codigo} · {equipo.nombre}
            </option>
          ))}
        </select>
      </div>

      {isPending && <p className="text-sm text-muted-foreground">Cargando incidencias…</p>}
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          No se han podido cargar las incidencias.
        </p>
      )}
      {incidencias?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {hayFiltros ? "No hay incidencias con estos filtros." : "Todavía no hay incidencias."}
        </p>
      )}
      {incidencias !== undefined && incidencias.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <CabeceraOrdenable
                campo="titulo"
                etiqueta="Título"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="equipo"
                etiqueta="Equipo"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="prioridad"
                etiqueta="Prioridad"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="estado"
                etiqueta="Estado"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="fechaApertura"
                etiqueta="Apertura"
                orden={orden}
                onOrdenar={ordenarPor}
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {incidencias.map((incidencia) => (
              <TableRow key={incidencia.id}>
                <TableCell className="font-medium">
                  <Link
                    to="/app/incidencias/$incidenciaId"
                    params={{ incidenciaId: String(incidencia.id) }}
                    className="hover:underline"
                  >
                    {incidencia.titulo}
                  </Link>
                </TableCell>
                <TableCell>{incidencia.equipo.codigo}</TableCell>
                <TableCell>{ETIQUETA_PRIORIDAD[incidencia.prioridad]}</TableCell>
                <TableCell>{ETIQUETA_ESTADO_INCIDENCIA[incidencia.estado]}</TableCell>
                <TableCell>{formatearFechaHora(incidencia.fechaApertura)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {respuesta !== undefined && (
        <Paginador pagina={respuesta} unidad="incidencias" onCambiar={setNumeroPagina} />
      )}
    </div>
  );
}
