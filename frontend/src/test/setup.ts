import { vi } from "vitest";
import "@testing-library/jest-dom/vitest";

Object.defineProperty(window, "scrollTo", {
  writable: true,
  value: () => {},
});

Object.defineProperty(window, "matchMedia", {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: () => {},
    removeListener: () => {},
    addEventListener: () => {},
    removeEventListener: () => {},
    dispatchEvent: () => {},
  }),
});

// La guarda de /app pregunta al servidor por la sesión: en los tests de páginas no hay servidor.
// Su propio test (auth.test.tsx) usa la versión real.
vi.mock("@/modules/auth/guarda", () => ({ exigirSesion: async () => {} }));
