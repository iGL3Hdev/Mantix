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
import { ApiError } from "@/lib/api-client";
import { mensajeDeError } from "@/lib/errores";
import { useCrearEquipo } from "@/modules/equipos/hooks";
import { esquemaEquipo } from "@/modules/equipos/schema";
import type { Equipo } from "@/modules/equipos/types";
import { useUbicaciones } from "@/modules/ubicaciones/hooks";

type Entrada = z.input<typeof esquemaEquipo>;
type Salida = z.output<typeof esquemaEquipo>;

const VACIO: Entrada = {
  codigo: "",
  nombre: "",
  ubicacionId: "",
  fabricante: "",
  modelo: "",
  numeroSerie: "",
};

function esCampo(campo: string): campo is keyof Entrada {
  return campo in VACIO;
}

const SELECT = "h-9 w-full rounded-md border border-input bg-background px-3 text-sm";

export function FormularioEquipo({ onGuardado }: { onGuardado: (equipo: Equipo) => void }) {
  const formulario = useForm<Entrada, unknown, Salida>({
    resolver: zodResolver(esquemaEquipo),
    defaultValues: VACIO,
  });
  const crear = useCrearEquipo();
  const { data: ubicaciones } = useUbicaciones();
  const [errorGeneral, setErrorGeneral] = useState<string | null>(null);

  async function guardar(datos: Salida) {
    setErrorGeneral(null);
    try {
      onGuardado(await crear.mutateAsync(datos));
    } catch (fallo) {
      if (fallo instanceof ApiError) {
        // RN-09: el código ya existe. Se enseña junto al campo, que es donde se corrige.
        if (fallo.codigo === "RN-09") {
          formulario.setError("codigo", { message: fallo.message });
          return;
        }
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
          name="codigo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Código</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={formulario.control}
          name="nombre"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Nombre</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={formulario.control}
          name="ubicacionId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Ubicación</FormLabel>
              <FormControl>
                <select {...field} className={SELECT}>
                  <option value="">Elige una ubicación</option>
                  {(ubicaciones ?? []).map((ubicacion) => (
                    <option key={ubicacion.id} value={ubicacion.id}>
                      {ubicacion.nombre}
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
          name="fabricante"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Fabricante</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={formulario.control}
          name="modelo"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Modelo</FormLabel>
              <FormControl>
                <Input {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={formulario.control}
          name="numeroSerie"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Número de serie</FormLabel>
              <FormControl>
                <Input {...field} />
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
          Crear equipo
        </Button>
      </form>
    </Form>
  );
}
