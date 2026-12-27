import { createFileRoute, useNavigate } from "@tanstack/react-router";

import { Logo } from "@/components/Logo";
import { FormularioLogin } from "@/modules/auth/components/FormularioLogin";

// Solo en el navegador, igual que /app: la sesión es una cookie y no hay nada que pintar en el servidor.
export const Route = createFileRoute("/login")({
  ssr: false,
  head: () => ({ meta: [{ title: "Iniciar sesión · Mantix" }] }),
  component: PaginaLogin,
});

function PaginaLogin() {
  const navegar = useNavigate();

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-sm space-y-6">
        <div className="flex justify-center">
          <Logo />
        </div>
        <h1 className="text-center font-display text-2xl font-semibold text-foreground">
          Iniciar sesión
        </h1>
        <FormularioLogin alIniciar={() => void navegar({ to: "/app" })} />
      </div>
    </main>
  );
}
