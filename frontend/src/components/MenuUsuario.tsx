import { useQueryClient } from "@tanstack/react-query";
import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cerrarSesion } from "@/modules/auth/api";
import { useUsuarioActual } from "@/modules/usuarios/hooks";
import type { Perfil } from "@/modules/usuarios/types";

const ETIQUETA_PERFIL: Record<Perfil, string> = {
  RESPONSABLE: "Responsable",
  TECNICO: "Técnico",
};

// Quién ha iniciado sesión y el botón para salir. Al cerrar sesión, AppLayout ve que ya no hay
// usuario y lleva a /login.
export function MenuUsuario() {
  const actual = useUsuarioActual();
  const cliente = useQueryClient();

  async function salir() {
    try {
      await cerrarSesion();
    } finally {
      // Con sesión cerrada, nada de lo que hay en memoria debe verlo la siguiente persona.
      cliente.clear();
    }
  }

  return (
    <div className="flex items-center gap-3">
      {actual !== undefined && (
        <div className="text-right text-sm leading-tight">
          <p className="font-medium text-foreground">{actual.nombre}</p>
          <p className="text-muted-foreground">{ETIQUETA_PERFIL[actual.perfil]}</p>
        </div>
      )}
      <Button type="button" variant="outline" size="sm" onClick={salir}>
        <LogOut aria-hidden="true" />
        Cerrar sesión
      </Button>
    </div>
  );
}
