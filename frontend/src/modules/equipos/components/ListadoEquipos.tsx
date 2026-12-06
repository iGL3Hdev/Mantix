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

  const filtros: FiltrosEquipos = {};
  if (estado !== "") filtros.estado = estado as EstadoEquipo;
  if (ubicacionId !== "") filtros.ubicacionId = Number(ubicacionId);
  if (texto !== "") filtros.q = texto;

  const hayFiltros = Object.keys(filtros).length > 0;

  const { data: equipos, isPending, isError } = useEquipos(filtros);
  const { data: ubicaciones } = useUbicaciones();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Buscar"
          placeholder="Buscar por código o nombre"
          value={texto}
          onChange={(evento) => setTexto(evento.target.value)}
          className={`${CAMPO} w-64`}
        />
        <select
          aria-label="Estado"
          value={estado}
          onChange={(evento) => setEstado(evento.target.value)}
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
          onChange={(evento) => setUbicacionId(evento.target.value)}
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
              <TableHead>Código</TableHead>
              <TableHead>Nombre</TableHead>
              <TableHead>Fabricante</TableHead>
              <TableHead>Ubicación</TableHead>
              <TableHead>Estado</TableHead>
              <TableHead>Alta</TableHead>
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
    </div>
  );
}
