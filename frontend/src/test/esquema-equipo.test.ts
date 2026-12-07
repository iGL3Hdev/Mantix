import { describe, expect, it } from "vitest";

import { esquemaEquipo } from "@/modules/equipos/schema";

// Lo que entrega el formulario: todo son textos, también la ubicación.
const VALIDO = {
  codigo: "ETI-001",
  nombre: "Etiquetadora",
  ubicacionId: "1",
  fabricante: "",
  modelo: "",
  numeroSerie: "",
};

function mensajeDe(campo: string, datos: Record<string, unknown>) {
  const resultado = esquemaEquipo.safeParse(datos);
  if (resultado.success) return undefined;
  return resultado.error.issues.find((fallo) => fallo.path[0] === campo)?.message;
}

describe("esquema del formulario de equipo", () => {
  it("acepta lo mínimo y convierte la ubicación en número", () => {
    const resultado = esquemaEquipo.safeParse(VALIDO);

    expect(resultado.success).toBe(true);
    expect(resultado.data).toEqual({ codigo: "ETI-001", nombre: "Etiquetadora", ubicacionId: 1 });
  });

  it("no envía los campos opcionales que están vacíos o solo tienen espacios", () => {
    const resultado = esquemaEquipo.safeParse({ ...VALIDO, fabricante: "   ", modelo: "" });

    expect(resultado.data?.fabricante).toBeUndefined();
    expect(resultado.data?.modelo).toBeUndefined();
    // Lo que viaja por la red: un campo undefined no aparece en el JSON.
    expect(JSON.stringify(resultado.data)).toBe(
      '{"codigo":"ETI-001","nombre":"Etiquetadora","ubicacionId":1}',
    );
  });

  it("recorta los espacios de los textos", () => {
    const resultado = esquemaEquipo.safeParse({
      ...VALIDO,
      codigo: "  ETI-001 ",
      fabricante: " Krones  ",
    });

    expect(resultado.data).toEqual({
      codigo: "ETI-001",
      nombre: "Etiquetadora",
      ubicacionId: 1,
      fabricante: "Krones",
    });
  });

  it("exige el código", () => {
    expect(mensajeDe("codigo", { ...VALIDO, codigo: "   " })).toBe("El código es obligatorio");
  });

  it("limita el código a 20 caracteres", () => {
    expect(mensajeDe("codigo", { ...VALIDO, codigo: "A".repeat(21) })).toBe("Máximo 20 caracteres");
    expect(mensajeDe("codigo", { ...VALIDO, codigo: "A".repeat(20) })).toBeUndefined();
  });

  it("exige el nombre y lo limita a 100 caracteres", () => {
    expect(mensajeDe("nombre", { ...VALIDO, nombre: "" })).toBe("El nombre es obligatorio");
    expect(mensajeDe("nombre", { ...VALIDO, nombre: "N".repeat(101) })).toBe(
      "Máximo 100 caracteres",
    );
  });

  it("exige elegir una ubicación", () => {
    expect(mensajeDe("ubicacionId", { ...VALIDO, ubicacionId: "" })).toBe("Elige una ubicación");
  });

  it.each(["fabricante", "modelo", "numeroSerie"])("limita %s a 100 caracteres", (campo) => {
    expect(mensajeDe(campo, { ...VALIDO, [campo]: "x".repeat(101) })).toBe("Máximo 100 caracteres");
  });
});
