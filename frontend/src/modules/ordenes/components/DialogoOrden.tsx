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
import { useUsuarios } from "@/modules/usuarios/hooks";

const SELECT = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

type DialogoOrdenProps = {
  enviar: (descripcion: string, tecnicoId?: number) => Promise<unknown>;
};

// Un botón que abre un diálogo para crear una orden: descripción obligatoria y técnico opcional.
export function DialogoOrden({ enviar }: DialogoOrdenProps) {
  const idDescripcion = useId();
  const idTecnico = useId();
  const [abierto, setAbierto] = useState(false);
  const [descripcion, setDescripcion] = useState("");
  const [tecnicoId, setTecnicoId] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const { data: usuarios } = useUsuarios();
  const tecnicos = (usuarios ?? []).filter(
    (usuario) => usuario.perfil === "TECNICO" && usuario.activo,
  );

  function cambiarApertura(valor: boolean) {
    setAbierto(valor);
    // Al abrir y al cerrar se vuelve a empezar con el formulario vacío.
    setDescripcion("");
    setTecnicoId("");
    setError(null);
  }

  async function confirmar() {
    setEnviando(true);
    setError(null);
    try {
      await enviar(descripcion.trim(), tecnicoId === "" ? undefined : Number(tecnicoId));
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
        <Button variant="outline">Crear orden</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Crear orden de trabajo</DialogTitle>
          <DialogDescription>
            Describe el trabajo a hacer. Si no eliges técnico, la orden queda pendiente de asignar.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor={idDescripcion}>Descripción</Label>
            <Textarea
              id={idDescripcion}
              value={descripcion}
              maxLength={5000}
              onChange={(evento) => setDescripcion(evento.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor={idTecnico}>Técnico</Label>
            <select
              id={idTecnico}
              className={SELECT}
              value={tecnicoId}
              onChange={(evento) => setTecnicoId(evento.target.value)}
            >
              <option value="">Sin asignar</option>
              {tecnicos.map((tecnico) => (
                <option key={tecnico.id} value={tecnico.id}>
                  {tecnico.nombre}
                </option>
              ))}
            </select>
          </div>
          {error !== null && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
        <DialogFooter>
          <Button onClick={confirmar} disabled={descripcion.trim() === "" || enviando}>
            Guardar orden
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
