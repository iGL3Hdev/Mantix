import { describe, expect, it } from "vitest";

import { esquemaIncidencia } from "@/modules/incidencias/schema";

const VALIDA = {
  equipoId: "7",
  titulo: "Fuga en el sello",
  descripcion: "Gotea agua por el eje.",
  prioridad: "CRITICA",
};

function errorEn(campo: string, entrada: Record<string, unknown>) {
  const resultado = esquemaIncidencia.safeParse(entrada);
  if (resultado.success) return undefined;
  return resultado.error.issues.find((problema) => problema.path[0] === campo)?.message;
}

describe("esquemaIncidencia", () => {
  it("acepta los datos válidos y pasa el equipo a número", () => {
    const resultado = esquemaIncidencia.safeParse(VALIDA);

    expect(resultado.success).toBe(true);
    expect(resultado.data).toEqual({
      equipoId: 7,
      titulo: "Fuga en el sello",
      descripcion: "Gotea agua por el eje.",
      prioridad: "CRITICA",
    });
  });

  it("quita los espacios sobrantes del título y la descripción", () => {
    const resultado = esquemaIncidencia.safeParse({
      ...VALIDA,
      titulo: "  Fuga  ",
      descripcion: " Gotea ",
    });

    expect(resultado.data?.titulo).toBe("Fuga");
    expect(resultado.data?.descripcion).toBe("Gotea");
  });

  it("exige elegir un equipo", () => {
    expect(errorEn("equipoId", { ...VALIDA, equipoId: "" })).toBe("Elige un equipo");
  });

  it("exige un título", () => {
    expect(errorEn("titulo", { ...VALIDA, titulo: "   " })).toBe("El título es obligatorio");
  });

  it("limita el título a 150 caracteres", () => {
    expect(esquemaIncidencia.safeParse({ ...VALIDA, titulo: "a".repeat(150) }).success).toBe(true);
    expect(errorEn("titulo", { ...VALIDA, titulo: "a".repeat(151) })).toBe("Máximo 150 caracteres");
  });

  it("exige una descripción", () => {
    expect(errorEn("descripcion", { ...VALIDA, descripcion: "  " })).toBe(
      "La descripción es obligatoria",
    );
  });

  it("limita la descripción a 5000 caracteres", () => {
    expect(esquemaIncidencia.safeParse({ ...VALIDA, descripcion: "a".repeat(5000) }).success).toBe(
      true,
    );
    expect(errorEn("descripcion", { ...VALIDA, descripcion: "a".repeat(5001) })).toBe(
      "Máximo 5000 caracteres",
    );
  });

  it("exige elegir una prioridad", () => {
    expect(errorEn("prioridad", { ...VALIDA, prioridad: "" })).toBe("Elige una prioridad");
  });

  it("no admite una prioridad que no existe", () => {
    expect(errorEn("prioridad", { ...VALIDA, prioridad: "URGENTE" })).toBe("Elige una prioridad");
  });
});
