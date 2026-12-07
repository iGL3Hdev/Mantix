import { z } from "zod";

const MAXIMO = "Máximo 100 caracteres";

// Un texto opcional: sin espacios sobrantes y, si queda vacío, se descarta.
const textoOpcional = z
  .string()
  .trim()
  .max(100, MAXIMO)
  .transform((texto) => (texto === "" ? undefined : texto))
  .optional();

export const esquemaEquipo = z.object({
  codigo: z.string().trim().min(1, "El código es obligatorio").max(20, "Máximo 20 caracteres"),
  nombre: z.string().trim().min(1, "El nombre es obligatorio").max(100, MAXIMO),
  // El <select> entrega un texto; la API quiere el número.
  ubicacionId: z.string().min(1, "Elige una ubicación").transform(Number),
  fabricante: textoOpcional,
  modelo: textoOpcional,
  numeroSerie: textoOpcional,
});
