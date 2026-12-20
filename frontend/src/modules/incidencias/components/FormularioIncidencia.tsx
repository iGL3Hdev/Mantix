import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import type { z } from "zod";

import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ApiError } from "@/lib/api-client";
import { mensajeDeError } from "@/lib/errores";
import { useTodosLosEquipos } from "@/modules/equipos/hooks";
import { ETIQUETA_PRIORIDAD } from "@/modules/incidencias/etiquetas";
import { useCrearIncidencia } from "@/modules/incidencias/hooks";
import { esquemaIncidencia } from "@/modules/incidencias/schema";
import type { IncidenciaDetalle } from "@/modules/incidencias/types";

type Entrada = z.input<typeof esquemaIncidencia>;
type Salida = z.output<typeof esquemaIncidencia>;

const VACIO: Entrada = { equipoId: "", titulo: "", descripcion: "", prioridad: "" };

function esCampo(campo: string): campo is keyof Entrada {
  return campo in VACIO;
}

const SELECT = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

export function FormularioIncidencia({
  onGuardado,
}: {
  onGuardado: (incidencia: IncidenciaDetalle) => void;
}) {
  const formulario = useForm<Entrada, unknown, Salida>({
    resolver: zodResolver(esquemaIncidencia),
    defaultValues: VACIO,
  });
  const crear = useCrearIncidencia();
  const { data: equipos } = useTodosLosEquipos();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  // Un equipo de baja no admite incidencias nuevas (RN-14): ni se ofrece.
  const equiposActivos = (equipos ?? []).filter((equipo) => equipo.estado !== "BAJA");

  async function guardar(datos: Salida) {
    setErrorGeneral(null);
    try {
      onGuardado(await crear.mutateAsync(datos));
    } catch (fallo) {
      if (fallo instanceof ApiError) {
        const deCampo = fallo.errores.filter((error) => esCampo(error.campo));
        if (deCampo.length > 0) {
          for (const error of deCampo) {
            if (esCampo(error.campo)) formulario.setError(error.campo, { message: error.mensaje });
          }
          return;
        }
      }
      setErrorGeneral(mensajeDeError(fallo));
    }
  }

  return (
    <Form {...formulario}>
      <form onSubmit={formulario.handleSubmit(guardar)} className="max-w-xl space-y-4" noValidate>
        <FormField
          control={formulario.control}
          name="equipoId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Equipo</FormLabel>
              <FormControl>
                <select {...field} className={SELECT}>
                  <option value="">Elige un equipo</option>
                  {equiposActivos.map((equipo) => (
                    <option key={equipo.id} value={equipo.id}>
                      {equipo.codigo} · {equipo.nombre}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={formulario.control}
          name="titulo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Título</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={formulario.control}
          name="descripcion"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Descripción</FormLabel>
              <FormControl>
                <Textarea {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={formulario.control}
          name="prioridad"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Prioridad</FormLabel>
              <FormControl>
                <select {...field} className={SELECT}>
                  <option value="">Elige una prioridad</option>
                  {Object.entries(ETIQUETA_PRIORIDAD).map(([valor, etiqueta]) => (
                    <option key={valor} value={valor}>
                      {etiqueta}
                    </option>
                  ))}
                </select>
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {errorGeneral !== null && (
          <p role="alert" className="text-sm text-destructive">
            {errorGeneral}
          </p>
        )}
        <Button type="submit" disabled={crear.isPending}>
          Abrir incidencia
        </Button>
      </form>
    </Form>
  );
}
