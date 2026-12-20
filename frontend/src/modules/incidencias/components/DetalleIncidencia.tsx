import { formatearFechaHora, legible } from "@/lib/formato";
import { ListaHistorial } from "@/modules/historial/components/ListaHistorial";
import { ETIQUETA_ESTADO_INCIDENCIA, ETIQUETA_PRIORIDAD } from "@/modules/incidencias/etiquetas";
import {
  useDescartarIncidencia,
  useHistorialIncidencia,
  useIncidencia,
  useReabrirIncidencia,
  useCambiarPrioridadIncidencia,
} from "@/modules/incidencias/hooks";
import { DialogoMotivo } from "@/components/DialogoMotivo";
import { DialogoPrioridad } from "@/modules/incidencias/components/DialogoPrioridad";
import { DialogoOrden } from "@/modules/ordenes/components/DialogoOrden";
import { useCrearOrden } from "@/modules/ordenes/hooks";
import { usePermisos } from "@/modules/usuarios/permisos";

export function DetalleIncidencia({ incidenciaId }: { incidenciaId: number }) {
  const { data: incidencia, isPending, isError } = useIncidencia(incidenciaId);
  const { data: historial } = useHistorialIncidencia(incidenciaId);
  const descartar = useDescartarIncidencia();
  const reabrir = useReabrirIncidencia();
  const cambiarPrioridad = useCambiarPrioridadIncidencia();
  const crearOrden = useCrearOrden();
  const { puedeGestionar } = usePermisos();

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Cargando incidencia…</p>;
  }
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        No se ha podido cargar la incidencia.
      </p>
    );
  }

  const ficha: [string, string][] = [
    ["Equipo", `${incidencia.equipo.codigo} · ${incidencia.equipo.nombre}`],
    ["Estado", ETIQUETA_ESTADO_INCIDENCIA[incidencia.estado]],
    ["Prioridad", ETIQUETA_PRIORIDAD[incidencia.prioridad]],
    ["Reportada por", incidencia.reportadaPor.nombre],
    ["Apertura", formatearFechaHora(incidencia.fechaApertura)],
    ["Cierre", incidencia.fechaCierre === null ? "—" : formatearFechaHora(incidencia.fechaCierre)],
    ["Descripción", incidencia.descripcion],
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">{incidencia.titulo}</h1>
        <dl className="grid max-w-xl grid-cols-[10rem_1fr] gap-x-4 gap-y-2 text-sm">
          {ficha.map(([termino, valor]) => (
            <div key={termino} className="contents">
              <dt className="text-muted-foreground">{termino}</dt>
              <dd className="whitespace-pre-line text-foreground">{valor}</dd>
            </div>
          ))}
        </dl>
        <div className="flex gap-2">
          {puedeGestionar &&
            (incidencia.estado === "ABIERTA" || incidencia.estado === "EN_CURSO") && (
              <DialogoPrioridad
                actual={incidencia.prioridad}
                enviar={(prioridad, comentario) =>
                  cambiarPrioridad.mutateAsync({ id: incidencia.id, prioridad, comentario })
                }
              />
            )}
          {puedeGestionar && incidencia.estado === "ABIERTA" && (
            <DialogoOrden
              enviar={(descripcion, tecnicoId) =>
                crearOrden.mutateAsync({ incidenciaId: incidencia.id, descripcion, tecnicoId })
              }
            />
          )}
          {puedeGestionar && incidencia.estado === "ABIERTA" && (
            <DialogoMotivo
              etiqueta="Descartar"
              titulo="Descartar la incidencia"
              descripcion="La incidencia dejará de estar activa. Indica por qué se descarta."
              etiquetaConfirmar="Confirmar descarte"
              enviar={(motivo) => descartar.mutateAsync({ id: incidencia.id, comentario: motivo })}
            />
          )}
          {puedeGestionar && incidencia.estado === "CERRADA" && (
            <DialogoMotivo
              etiqueta="Reabrir"
              titulo="Reabrir la incidencia"
              descripcion="La incidencia volverá a estar abierta. Indica por qué se reabre."
              etiquetaConfirmar="Confirmar reapertura"
              enviar={(motivo) => reabrir.mutateAsync({ id: incidencia.id, comentario: motivo })}
            />
          )}
        </div>
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">Órdenes</h2>
        {incidencia.ordenes.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay órdenes.</p>
        ) : (
          <ul aria-label="Órdenes" className="space-y-2 text-sm">
            {incidencia.ordenes.map((orden) => (
              <li key={orden.id} className="rounded-md border border-border p-3">
                {`Orden ${orden.id} · ${legible(orden.estado)} · ${orden.tecnico?.nombre ?? "Sin asignar"}`}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">Historial</h2>
        {historial !== undefined && <ListaHistorial entradas={historial} />}
      </section>
    </div>
  );
}
