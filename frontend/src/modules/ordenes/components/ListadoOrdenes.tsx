import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { CabeceraOrdenable } from "@/components/CabeceraOrdenable";
import { Paginador } from "@/components/Paginador";
import { Button } from "@/components/ui/button";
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
import type { EstadoOrden } from "@/modules/incidencias/types";
import { ETIQUETA_ESTADO_ORDEN } from "@/modules/ordenes/etiquetas";
import { useOrdenes } from "@/modules/ordenes/hooks";
import type { FiltrosOrdenes } from "@/modules/ordenes/types";
import { useUsuarioActual, useUsuarios } from "@/modules/usuarios/hooks";

const CAMPO = "h-9 rounded-md border border-input bg-background px-3 text-sm";

export function ListadoOrdenes() {
  const [estado, setEstado] = useState("");
  const [tecnicoId, setTecnicoId] = useState("");
  const [soloMias, setSoloMias] = useState(false);
  const actual = useUsuarioActual();
  const [numeroPagina, setNumeroPagina] = useState(0);
  const [orden, setOrden] = useState<Orden>({ campo: "fechaCreacion", sentido: "desc" });

  const filtros: FiltrosOrdenes = {};
  if (estado !== "") filtros.estado = estado as EstadoOrden;
  // «Mis órdenes» manda sobre el filtro de técnico: es el técnico que ha iniciado sesión.
  if (soloMias && actual !== undefined) filtros.tecnicoId = actual.id;
  else if (tecnicoId !== "") filtros.tecnicoId = Number(tecnicoId);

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
  } = useOrdenes({ ...filtros, page: numeroPagina, sort: aSort(orden) });
  const ordenes = respuesta?.contenido;
  const { data: usuarios } = useUsuarios();
  const tecnicos = (usuarios ?? []).filter(
    (usuario) => usuario.perfil === "TECNICO" && usuario.activo,
  );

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
          {Object.entries(ETIQUETA_ESTADO_ORDEN).map(([valor, etiqueta]) => (
            <option key={valor} value={valor}>
              {etiqueta}
            </option>
          ))}
        </select>
        <select
          aria-label="Técnico"
          value={soloMias && actual !== undefined ? String(actual.id) : tecnicoId}
          disabled={soloMias}
          onChange={(evento) => cambiarFiltro(setTecnicoId, evento.target.value)}
          className={CAMPO}
        >
          <option value="">Todos los técnicos</option>
          {tecnicos.map((tecnico) => (
            <option key={tecnico.id} value={tecnico.id}>
              {tecnico.nombre}
            </option>
          ))}
        </select>
        {actual?.perfil === "TECNICO" && (
          <Button
            type="button"
            variant={soloMias ? "default" : "outline"}
            size="sm"
            aria-pressed={soloMias}
            onClick={() => {
              setSoloMias(!soloMias);
              setNumeroPagina(0);
            }}
          >
            Mis órdenes
          </Button>
        )}
      </div>

      {isPending && <p className="text-sm text-muted-foreground">Cargando órdenes…</p>}
      {isError && (
        <p role="alert" className="text-sm text-destructive">
          No se han podido cargar las órdenes.
        </p>
      )}
      {ordenes?.length === 0 && (
        <p className="text-sm text-muted-foreground">
          {hayFiltros ? "No hay órdenes con estos filtros." : "Todavía no hay órdenes."}
        </p>
      )}
      {ordenes !== undefined && ordenes.length > 0 && (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Orden</TableHead>
              <TableHead>Incidencia</TableHead>
              <TableHead>Equipo</TableHead>
              <CabeceraOrdenable
                campo="estado"
                etiqueta="Estado"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="tecnico"
                etiqueta="Técnico"
                orden={orden}
                onOrdenar={ordenarPor}
              />
              <CabeceraOrdenable
                campo="fechaCreacion"
                etiqueta="Creación"
                orden={orden}
                onOrdenar={ordenarPor}
              />
            </TableRow>
          </TableHeader>
          <TableBody>
            {ordenes.map((orden) => (
              <TableRow key={orden.id}>
                <TableCell className="font-medium">
                  <Link
                    to="/app/ordenes/$ordenId"
                    params={{ ordenId: String(orden.id) }}
                    className="hover:underline"
                  >
                    {`Orden ${orden.id}`}
                  </Link>
                </TableCell>
                <TableCell>{orden.incidencia.titulo}</TableCell>
                <TableCell>{orden.equipo.codigo}</TableCell>
                <TableCell>{ETIQUETA_ESTADO_ORDEN[orden.estado]}</TableCell>
                <TableCell>{orden.tecnico?.nombre ?? "Sin asignar"}</TableCell>
                <TableCell>{formatearFechaHora(orden.fechaCreacion)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
      {respuesta !== undefined && (
        <Paginador pagina={respuesta} unidad="órdenes" onCambiar={setNumeroPagina} />
      )}
    </div>
  );
}
