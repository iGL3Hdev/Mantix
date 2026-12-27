import { setUsuarioId } from "@/lib/usuario-actual";

// Cliente común de la API: añade la base /api, convierte el cuerpo a JSON, envía la cookie de
// sesión, devuelve el token CSRF en las escrituras y traduce los errores a ApiError.
const BASE = "/api";
const SIN_CONEXION = "No se ha podido conectar con el servidor.";

export type ErrorDeCampo = { campo: string; mensaje: string };

export class ApiError extends Error {
  readonly estado: number;
  readonly codigo: string;
  readonly errores: ErrorDeCampo[];

  constructor(estado: number, codigo: string, mensaje: string, errores: ErrorDeCampo[] = []) {
    super(mensaje);
    this.name = "ApiError";
    this.estado = estado;
    this.codigo = codigo;
    this.errores = errores;
  }
}

type Parametros = Record<string, string | number | boolean | null | undefined>;

type Opciones = {
  metodo?: "GET" | "POST" | "PUT";
  cuerpo?: unknown;
  params?: Parametros;
};

// El backend entrega el token CSRF en la cookie XSRF-TOKEN; en toda escritura hay que devolverlo
// en la cabecera X-XSRF-TOKEN.
function tokenCsrf(): string | null {
  for (const parte of document.cookie.split("; ")) {
    const [nombre, ...valor] = parte.split("=");
    if (nombre === "XSRF-TOKEN") return decodeURIComponent(valor.join("="));
  }
  return null;
}

function aQuery(params: Parametros | undefined): string {
  const query = new URLSearchParams();
  for (const [clave, valor] of Object.entries(params ?? {})) {
    if (valor !== null && valor !== undefined && valor !== "") {
      query.set(clave, String(valor));
    }
  }
  const texto = query.toString();
  return texto === "" ? "" : `?${texto}`;
}

export async function apiFetch<T>(ruta: string, opciones: Opciones = {}): Promise<T> {
  const { metodo = "GET", cuerpo, params } = opciones;

  const cabeceras: Record<string, string> = { Accept: "application/json" };
  if (metodo !== "GET") {
    const token = tokenCsrf();
    if (token !== null) cabeceras["X-XSRF-TOKEN"] = token;
  }

  const peticion: RequestInit = { method: metodo, headers: cabeceras, credentials: "same-origin" };
  if (cuerpo !== undefined) {
    cabeceras["Content-Type"] = "application/json";
    peticion.body = JSON.stringify(cuerpo);
  }

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BASE}${ruta}${aQuery(params)}`, peticion);
  } catch {
    throw new ApiError(0, "ERROR_DE_RED", SIN_CONEXION);
  }

  if (respuesta.ok) {
    if (respuesta.status === 204) return undefined as T;
    return (await respuesta.json()) as T;
  }
  const error = await aApiError(respuesta);
  // Una ruta protegida que responde 401: la sesión ha caducado. (El 401 del login son
  // credenciales erróneas y no cambia nada.)
  if (error.estado === 401 && !ruta.startsWith("/auth/")) {
    setUsuarioId(null);
  }
  throw error;
}

type Problema = { codigo?: unknown; detail?: unknown; errores?: ErrorDeCampo[] };

// La API devuelve los errores como ProblemDetail con "codigo" (y "errores" si es de validación).
// Si la respuesta no es eso (p. ej. un 502 del proxy con una página HTML) se trata como error de red.
async function aApiError(respuesta: Response): Promise<ApiError> {
  try {
    const problema = (await respuesta.json()) as Problema;
    if (typeof problema.codigo === "string") {
      const mensaje =
        typeof problema.detail === "string" ? problema.detail : "La petición ha fallado.";
      return new ApiError(respuesta.status, problema.codigo, mensaje, problema.errores ?? []);
    }
  } catch {
    // El cuerpo no era JSON.
  }
  // El filtro de seguridad responde 401 sin cuerpo cuando no hay sesión.
  if (respuesta.status === 401) {
    return new ApiError(401, "USUARIO_NO_IDENTIFICADO", "No hay sesión iniciada.");
  }
  return new ApiError(respuesta.status, "ERROR_DE_RED", SIN_CONEXION);
}
