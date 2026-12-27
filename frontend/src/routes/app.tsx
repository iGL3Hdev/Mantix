import { createFileRoute } from "@tanstack/react-router";

import { AppLayout } from "@/components/AppLayout";
import { exigirSesion } from "@/modules/auth/guarda";

// La aplicación sólo se pinta en el navegador (decisión del 2026-11-25): los datos se piden a /api
// desde el cliente. La landing sigue con SSR. Sin sesión iniciada, se lleva a /login.
export const Route = createFileRoute("/app")({
  ssr: false,
  beforeLoad: exigirSesion,
  component: AppLayout,
});
