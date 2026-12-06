// "2026-10-18 -> 18/10/2026", sin pasar por Date, para no depender de la zona horaria.
export function formatearFecha(iso: string): string {
  const [anio, mes, dia] = iso.split("-");
  return `${dia}/${mes}/${anio}`;
}

const FECHA_HORA = new Intl.DateTimeFormat("es-ES", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Madrid",
});

// "2026-10-18T12:00:00Z" (UTC) -> "18/10/2026, 14:00" (hora de la planta).
export function formatearFechaHora(iso: string): string {
  return FECHA_HORA.format(new Date(iso));
}

// "EN_CURSO" -> "En curso"; sin valor, un guion.
export function legible(valor: string | null): string {
  if (valor === null) return "-";
  const texto = valor.replaceAll("_", " ").toLowerCase();
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}
