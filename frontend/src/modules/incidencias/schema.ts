import { z } from "zod";

export const esquemaIncidencia = z.object({
  // El <select> entrega un texto; la API quiere el número.
  equipoId: z.string().min(1, "Elige un equipo").transform(Number),
  titulo: z.string().trim().min(1, "El título es obligatorio").max(150, "Máximo 150 caracteres"),
  descripcion: z
    .string()
    .trim()
    .min(1, "La descripción es obligatoria")
    .max(5000, "Máximo 5000 caracteres"),
  // Con `message` el mismo aviso sirve para «sin elegir» (cadena vacía) y para un valor inventado.
  // Entra como texto (el <select> arranca vacío) y el enum comprueba que sea una prioridad real.
  // Con `message`, el mismo aviso sirve para «sin elegir» y para un valor inventado.
  prioridad: z
    .string()
    .pipe(z.enum(["BAJA", "MEDIA", "ALTA", "CRITICA"], { message: "Elige una prioridad" })),
});
