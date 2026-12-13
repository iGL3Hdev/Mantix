import { useId, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { mensajeDeError } from "@/lib/errores";
import { ETIQUETA_PRIORIDAD } from "@/modules/incidencias/etiquetas";
import type { PrioridadIncidencia } from "@/modules/incidencias/types";

const SELECT = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

type DialogoPrioridadProps = {
  actual: PrioridadIncidencia;
  enviar: (prioridad: PrioridadIncidencia, comentario?: string) => Promise<unknown>;
};

// Un botón que abre un diálogo para cambiar la prioridad, con un comentario opcional.
export function DialogoPrioridad({ actual, enviar }: DialogoPrioridadProps) {
  const idPrioridad = useId();
  const idComentario = useId();
  const [abierto, setAbierto] = useState(false);
  const [prioridad, setPrioridad] = useState<PrioridadIncidencia>(actual);
  const [comentario, setComentario] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function cambiarApertura(valor: boolean) {
    setAbierto(valor);
    // Al abrir y al cerrar se vuelve a empezar desde la prioridad que tiene ahora la incidencia.
    setPrioridad(actual);
    setComentario("");
    setError(null);
  }

  async function confirmar() {
    setEnviando(true);
    setError(null);
    try {
      const texto = comentario.trim();
      await enviar(prioridad, texto === "" ? undefined : texto);
      cambiarApertura(false);
    } catch (fallo) {
      setError(mensajeDeError(fallo));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={cambiarApertura}>
      <DialogTrigger asChild>
        <Button variant="outline">Cambiar prioridad</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Cambiar la prioridad</DialogTitle>
          <DialogDescription>Elige la nueva prioridad de la incidencia.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={idPrioridad}>Prioridad</Label>
            <select
              id={idPrioridad}
              className={SELECT}
              value={prioridad}
              onChange={(evento) => setPrioridad(evento.target.value as PrioridadIncidencia)}
            >
              {Object.entries(ETIQUETA_PRIORIDAD).map(([valor, etiqueta]) => (
                <option key={valor} value={valor}>
                  {etiqueta}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor={idComentario}>Comentario (opcional)</Label>
            <Textarea
              id={idComentario}
              value={comentario}
              maxLength={500}
              onChange={(evento) => setComentario(evento.target.value)}
            />
          </div>
          {error !== null && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={confirmar} disabled={prioridad === actual || enviando}>
            Guardar prioridad
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
