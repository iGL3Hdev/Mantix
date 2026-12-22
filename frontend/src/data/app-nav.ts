import { Boxes, ChartColumn, ClipboardList, TriangleAlert, type LucideIcon } from "lucide-react";

export type AppNavItem = {
  label: string;
  to: "/app/equipos" | "/app/incidencias" | "/app/ordenes" | "/app/indicadores";
  icon: LucideIcon;
};

export const appNavItems: AppNavItem[] = [
  { label: "Equipos", to: "/app/equipos", icon: Boxes },
  { label: "Incidencias", to: "/app/incidencias", icon: TriangleAlert },
  { label: "Órdenes", to: "/app/ordenes", icon: ClipboardList },
  { label: "Indicadores", to: "/app/indicadores", icon: ChartColumn },
];
