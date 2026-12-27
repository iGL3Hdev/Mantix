import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

// En este test la guarda es la de verdad (en setup.ts está sustituida por una que no hace nada).
vi.mock("@/modules/auth/guarda", async (importarOriginal) => importarOriginal());

import { getUsuarioId, setUsuarioId } from "@/lib/usuario-actual";
import { cerrarSesion, iniciarSesion, obtenerSesion } from "@/modules/auth/api";
import { exigirSesion } from "@/modules/auth/guarda";
import type { Usuario } from "@/modules/usuarios/types";

const ANA: Usuario = {
  id: 2,
  nombre: "Ana Ruiz",
  email: "ana@mantix.local",
  perfil: "TECNICO",
  activo: true,
};

const fetchMock = vi.fn();

function json(estado: number, cuerpo: unknown) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado,
    headers: { "content-type": estado >= 400 ? "application/problem+json" : "application/json" },
  });
}

describe("módulo de autenticación", () => {
  beforeEach(() => {
    setUsuarioId(null);
    fetchMock.mockReset();
    vi.stubGlobal("fetch", fetchMock);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  describe("iniciarSesion", () => {
    it("envía el correo y la contraseña a /api/auth/login y devuelve el usuario", async () => {
      fetchMock.mockResolvedValueOnce(json(200, ANA));

      const usuario = await iniciarSesion("ana@mantix.local", "mantix-dev");

      expect(usuario).toEqual(ANA);
      const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/auth/login");
      expect(init.method).toBe("POST");
      expect(init.body).toBe('{"email":"ana@mantix.local","password":"mantix-dev"}');
    });

    it("recuerda el id del usuario que ha iniciado sesión", async () => {
      fetchMock.mockResolvedValueOnce(json(200, ANA));

      await iniciarSesion("ana@mantix.local", "mantix-dev");

      expect(getUsuarioId()).toBe(2);
    });

    it("con credenciales erróneas lanza el error de la API y no recuerda a nadie", async () => {
      fetchMock.mockResolvedValueOnce(
        json(401, {
          codigo: "USUARIO_NO_IDENTIFICADO",
          detail: "Correo o contraseña incorrectos.",
        }),
      );

      await expect(iniciarSesion("ana@mantix.local", "mal")).rejects.toMatchObject({
        estado: 401,
        message: "Correo o contraseña incorrectos.",
      });
      expect(getUsuarioId()).toBeNull();
    });
  });

  describe("cerrarSesion", () => {
    it("pide /api/auth/logout y deja la aplicación sin usuario", async () => {
      setUsuarioId(2);
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

      await cerrarSesion();

      const [url, init] = fetchMock.mock.lastCall as [string, RequestInit];
      expect(url).toBe("/api/auth/logout");
      expect(init.method).toBe("POST");
      expect(getUsuarioId()).toBeNull();
    });
  });

  describe("obtenerSesion", () => {
    it("pide /api/auth/me y devuelve el usuario", async () => {
      fetchMock.mockResolvedValueOnce(json(200, ANA));

      expect(await obtenerSesion()).toEqual(ANA);
      expect(fetchMock.mock.lastCall?.[0]).toBe("/api/auth/me");
    });
  });

  describe("exigirSesion (guarda de /app)", () => {
    it("si ya sabemos quién es, no pregunta al servidor", async () => {
      setUsuarioId(2);

      await exigirSesion();

      expect(fetchMock).not.toHaveBeenCalled();
    });

    it("si no lo sabemos, recupera la sesión del servidor y recuerda al usuario", async () => {
      fetchMock.mockResolvedValueOnce(json(200, ANA));

      await exigirSesion();

      expect(getUsuarioId()).toBe(2);
    });

    it("si el servidor dice que no hay sesión, redirige a /login", async () => {
      fetchMock.mockResolvedValueOnce(new Response(null, { status: 401 }));

      await expect(exigirSesion()).rejects.toMatchObject({
        options: { to: "/login" },
      });
    });

    it("si el servidor no responde, el error sigue su camino (no se confunde con no tener sesión)", async () => {
      fetchMock.mockRejectedValueOnce(new TypeError("Failed to fetch"));

      await expect(exigirSesion()).rejects.toMatchObject({ codigo: "ERROR_DE_RED" });
    });
  });
});
