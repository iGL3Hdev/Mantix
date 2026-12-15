import { Link } from "@tanstack/react-router";
import { useState } from "react";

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
import { useUsuarios } from "@/modules/usuarios/hooks";

const CAMPO = "h-9 rounded-md border border-input bg-background px-3 text-sm";

export function ListadoOrdenes() {
  const [estado, setEstado] = useState("");
  const [tecnicoId, setTecnicoId] = useState("");

  const filtros: FiltrosOrdenes = {};
  if (estado !== "") filtros.estado = estado as EstadoOrden;
  if (tecnicoId !== "") filtros.tecnicoId = Number(tecnicoId);

  const hayFiltros = Object.keys(filtros).length > 0;

  const { data: ordenes, isPending, isError } = useOrdenes(filtros);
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
          onChange={(evento) => setEstado(evento.target.value)}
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
          value={tecnicoId}
          onChange={(evento) => setTecnicoId(evento.target.value)}
          className={CAMPO}
        >
          <option value="">Todos los técnicos</option>
          {tecnicos.map((tecnico) => (
            <option key={tecnico.id} value={tecnico.id}>
              {tecnico.nombre}
            </option>
          ))}
        </select>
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
              <TableHead>Estado</TableHead>
              <TableHead>Técnico</TableHead>
              <TableHead>Creación</TableHead>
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
    </div>
  );
}
