import { act, renderHook } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { getUsuarioId, setUsuarioId, subscribe, useUsuarioId } from "@/lib/usuario-actual";

describe("usuario actual", () => {
  beforeEach(() => {
    localStorage.clear();
    setUsuarioId(null);
  });

  it("no hay usuario hasta que se inicia sesión", () => {
    expect(getUsuarioId()).toBeNull();
  });

  it("recuerda el usuario de la sesión", () => {
    setUsuarioId(2);

    expect(getUsuarioId()).toBe(2);
  });

  it("no lo guarda en el navegador: la sesión vive en la cookie del servidor", () => {
    setUsuarioId(2);

    expect(localStorage.length).toBe(0);
  });

  it("se puede dejar sin usuario", () => {
    setUsuarioId(2);

    setUsuarioId(null);

    expect(getUsuarioId()).toBeNull();
  });

  it("avisa a quien está suscrito cada vez que cambia, y deja de avisar al darse de baja", () => {
    const aviso = vi.fn();
    const darDeBaja = subscribe(aviso);

    setUsuarioId(2);
    expect(aviso).toHaveBeenCalledTimes(1);

    darDeBaja();
    setUsuarioId(3);
    expect(aviso).toHaveBeenCalledTimes(1);
  });

  it("el hook devuelve el usuario y se actualiza cuando cambia", () => {
    const { result } = renderHook(() => useUsuarioId());
    expect(result.current).toBeNull();

    act(() => setUsuarioId(2));

    expect(result.current).toBe(2);
  });
});
