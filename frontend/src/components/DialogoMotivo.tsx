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

type DialogoMotivoProps = {
  etiqueta: string;
  titulo: string;
  descripcion: string;
  etiquetaConfirmar: string;
  enviar: (motivo: string) => Promise<unknown>;
  // Cómo se llama el texto que se pide ("Motivo" por defecto) y cuánto puede medir.
  campo?: string | undefined;
  maxCaracteres?: number | undefined;
};

// Un botón que abre un diálogo pidiendo el motivo (obligatorio) de una acción.
export function DialogoMotivo({
  etiqueta,
  titulo,
  descripcion,
  etiquetaConfirmar,
  enviar,
  campo = "Motivo",
  maxCaracteres = 500,
}: DialogoMotivoProps) {
  const idMotivo = useId();
  const [abierto, setAbierto] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  function cambiarApertura(valor: boolean) {
    setAbierto(valor);
    if (!valor) {
      setMotivo("");
      setError(null);
    }
  }

  async function confirmar() {
    setEnviando(true);
    setError(null);
    try {
      await enviar(motivo.trim());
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
        <Button variant="outline">{etiqueta}</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{titulo}</DialogTitle>
          <DialogDescription>{descripcion}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor={idMotivo}>{campo}</Label>
          <Textarea
            id={idMotivo}
            value={motivo}
            maxLength={maxCaracteres}
            onChange={(evento) => setMotivo(evento.target.value)}
          />
          {error !== null && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={confirmar} disabled={motivo.trim() === "" || enviando}>
            {etiquetaConfirmar}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
