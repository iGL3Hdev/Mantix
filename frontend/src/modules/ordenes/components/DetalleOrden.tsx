import { formatearFechaHora } from "@/lib/formato";
import { ListaHistorial } from "@/modules/historial/components/ListaHistorial";
import { ETIQUETA_ESTADO_ORDEN } from "@/modules/ordenes/etiquetas";
import { useAccionOrden, useHistorialOrden, useOrden } from "@/modules/ordenes/hooks";
import { Button } from "@/components/ui/button";
import { mensajeDeError } from "@/lib/errores";
import { DialogoMotivo } from "@/components/DialogoMotivo";
import {
  asignarOrden,
  cancelarOrden,
  empezarOrden,
  reasignarOrden,
  rechazarOrden,
  resolverOrden,
  validarOrden,
} from "@/modules/ordenes/api";
import { DialogoTecnico } from "@/modules/ordenes/components/DialogoTecnico";
import { usePermisos } from "@/modules/usuarios/permisos";

function fechaOGuion(fecha: string | null) {
  return fecha === null ? "—" : formatearFechaHora(fecha);
}

export function DetalleOrden({ ordenId }: { ordenId: number }) {
  const { data: orden, isPending, isError } = useOrden(ordenId);
  const { data: historial } = useHistorialOrden(ordenId);
  const { puedeGestionar, puedeEjecutar } = usePermisos();
  const empezar = useAccionOrden(empezarOrden);
  const validar = useAccionOrden(validarOrden);
  const asignar = useAccionOrden(({ id, tecnicoId }: { id: number; tecnicoId: number }) =>
    asignarOrden(id, tecnicoId),
  );
  const reasignar = useAccionOrden(({ id, tecnicoId }: { id: number; tecnicoId: number }) =>
    reasignarOrden(id, tecnicoId),
  );
  const resolver = useAccionOrden(({ id, texto }: { id: number; texto: string }) =>
    resolverOrden(id, texto),
  );
  const rechazar = useAccionOrden(({ id, texto }: { id: number; texto: string }) =>
    rechazarOrden(id, texto),
  );
  const cancelar = useAccionOrden(({ id, texto }: { id: number; texto: string }) =>
    cancelarOrden(id, texto),
  );

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Cargando orden…</p>;
  }
  if (isError) {
    return (
      <p role="alert" className="text-sm text-destructive">
        No se ha podido cargar la orden.
      </p>
    );
  }

  const error = empezar.error ?? validar.error;
  const trabajando = empezar.isPending || validar.isPending;
  const ficha: [string, string][] = [
    ["Incidencia", orden.incidencia.titulo],
    ["Equipo", `${orden.equipo.codigo} · ${orden.equipo.nombre}`],
    ["Estado", ETIQUETA_ESTADO_ORDEN[orden.estado]],
    ["Técnico", orden.tecnico?.nombre ?? "Sin asignar"],
    ["Creada por", orden.creadaPor.nombre],
    ["Creación", formatearFechaHora(orden.fechaCreacion)],
    ["Inicio", fechaOGuion(orden.fechaInicio)],
    ["Fin", fechaOGuion(orden.fechaFin)],
    ["Descripción", orden.descripcion],
    ["Resolución", orden.resolucion ?? "—"],
  ];

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h1 className="font-display text-2xl font-semibold text-foreground">
          {`Orden ${orden.id}`}
        </h1>
        <dl className="grid max-w-xl grid-cols-[10rem_1fr] gap-x-4 gap-y-2 text-sm">
          {ficha.map(([termino, valor]) => (
            <div key={termino} className="contents">
              <dt className="text-muted-foreground">{termino}</dt>
              <dd className="whitespace-pre-line text-foreground">{valor}</dd>
            </div>
          ))}
        </dl>
        <div className="flex gap-2">
          {puedeGestionar && orden.estado === "PENDIENTE" && (
            <DialogoTecnico
              etiqueta="Asignar"
              titulo="Asignar técnico"
              descripcion="Elige quién hará el trabajo."
              etiquetaConfirmar="Confirmar asignación"
              enviar={(tecnicoId) => asignar.mutateAsync({ id: orden.id, tecnicoId })}
            />
          )}
          {puedeGestionar && orden.estado === "ASIGNADA" && (
            <DialogoTecnico
              etiqueta="Reasignar"
              titulo="Reasignar técnico"
              descripcion="Elige el nuevo técnico de la orden."
              etiquetaConfirmar="Confirmar reasignación"
              actual={orden.tecnico?.id}
              enviar={(tecnicoId) => reasignar.mutateAsync({ id: orden.id, tecnicoId })}
            />
          )}
          {puedeEjecutar(orden.tecnico?.id) && orden.estado === "ASIGNADA" && (
            <Button
              variant="outline"
              disabled={trabajando}
              onClick={() => empezar.mutate(orden.id)}
            >
              Empezar
            </Button>
          )}
          {puedeGestionar && orden.estado === "RESUELTA" && (
            <Button
              variant="outline"
              disabled={trabajando}
              onClick={() => validar.mutate(orden.id)}
            >
              Validar
            </Button>
          )}
          {puedeEjecutar(orden.tecnico?.id) && orden.estado === "EN_CURSO" && (
            <DialogoMotivo
              etiqueta="Resolver"
              titulo="Resolver la orden"
              descripcion="Describe qué se ha hecho. El responsable la validará o la rechazará."
              etiquetaConfirmar="Confirmar resolución"
              campo="Resolución"
              maxCaracteres={5000}
              enviar={(texto) => resolver.mutateAsync({ id: orden.id, texto })}
            />
          )}
          {puedeGestionar && orden.estado === "RESUELTA" && (
            <DialogoMotivo
              etiqueta="Rechazar"
              titulo="Rechazar la resolución"
              descripcion="La orden volverá a estar en curso. Indica por qué se rechaza."
              etiquetaConfirmar="Confirmar rechazo"
              enviar={(texto) => rechazar.mutateAsync({ id: orden.id, texto })}
            />
          )}
          {puedeGestionar &&
            (orden.estado === "PENDIENTE" ||
              orden.estado === "ASIGNADA" ||
              orden.estado === "EN_CURSO") && (
              <DialogoMotivo
                etiqueta="Cancelar"
                titulo="Cancelar la orden"
                descripcion="La incidencia volverá a estar abierta. Indica por qué se cancela la orden."
                etiquetaConfirmar="Confirmar cancelación"
                enviar={(texto) => cancelar.mutateAsync({ id: orden.id, texto })}
              />
            )}
        </div>
        {error !== null && (
          <p role="alert" className="text-sm text-destructive">
            {mensajeDeError(error)}
          </p>
        )}
      </section>
      <section className="space-y-3">
        <h2 className="font-display text-lg font-semibold text-foreground">Historial</h2>
        {historial !== undefined && <ListaHistorial entradas={historial} />}
      </section>
    </div>
  );
}
