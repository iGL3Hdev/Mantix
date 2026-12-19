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
import { mensajeDeError } from "@/lib/errores";
import { useUsuarios } from "@/modules/usuarios/hooks";

const SELECT = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

type DialogoTecnicoProps = {
  etiqueta: string;
  titulo: string;
  descripcion: string;
  etiquetaConfirmar: string;
  // El técnico que ya tiene la orden, si lo hay: no se ofrece, porque cambiar al mismo no tiene sentido (RN-24).
  actual?: number | undefined;
  enviar: (tecnicoId: number) => Promise<unknown>;
};

// Un botón que abre un diálogo para elegir un técnico (obligatorio) y hacer una acción con él.
export function DialogoTecnico({
  etiqueta,
  titulo,
  descripcion,
  etiquetaConfirmar,
  actual,
  enviar,
}: DialogoTecnicoProps) {
  const idTecnico = useId();
  const [abierto, setAbierto] = useState(false);
  const [tecnicoId, setTecnicoId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const { data: usuarios } = useUsuarios();
  const tecnicos = (usuarios ?? []).filter(
    (usuario) => usuario.perfil === "TECNICO" && usuario.activo && usuario.id !== actual,
  );

  function cambiarApertura(valor: boolean) {
    setAbierto(valor);
    setTecnicoId("");
    setError(null);
  }

  async function confirmar() {
    setEnviando(true);
    setError(null);
    try {
      await enviar(Number(tecnicoId));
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
          <Label htmlFor={idTecnico}>Técnico</Label>
          <select
            id={idTecnico}
            className={SELECT}
            value={tecnicoId}
            onChange={(evento) => setTecnicoId(evento.target.value)}
          >
            <option value="">Elige un técnico</option>
            {tecnicos.map((tecnico) => (
              <option key={tecnico.id} value={tecnico.id}>
                {tecnico.nombre}
              </option>
            ))}
          </select>
          {error !== null && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={confirmar} disabled={tecnicoId === "" || enviando}>
            {etiquetaConfirmar}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
