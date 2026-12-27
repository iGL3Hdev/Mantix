import { useSyncExternalStore } from "react";

// El usuario que ha iniciado sesión. La sesión de verdad vive en la cookie del servidor; aquí solo
// se recuerda su id mientras la página está abierta, y se rellena al iniciar sesión o al
// recuperar la sesión con /api/auth/me. Tras una recarga se vuelve a pedir al servidor.
let usuarioId: number | null = null;

const oyentes = new Set<() => void>();

export function getUsuarioId(): number | null {
  return usuarioId;
}

export function setUsuarioId(id: number | null): void {
  usuarioId = id;
  oyentes.forEach((oyente) => oyente());
}

export function subscribe(oyente: () => void): () => void {
  oyentes.add(oyente);
  return () => {
    oyentes.delete(oyente);
  };
}

export function useUsuarioId(): number | null {
  // El tercer argumento es el valor en el servidor, donde no hay sesión.
  return useSyncExternalStore(subscribe, getUsuarioId, () => null);
}
