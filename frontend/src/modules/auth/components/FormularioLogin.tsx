import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ApiError } from "@/lib/api-client";
import { mensajeDeError } from "@/lib/errores";
import { iniciarSesion } from "@/modules/auth/api";

type Props = { alIniciar: () => void };

export function FormularioLogin({ alIniciar }: Props) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent) {
    evento.preventDefault();
    if (email.trim() === "" || password === "") {
      setError("Escribe tu correo y tu contraseña.");
      return;
    }
    setError(null);
    setEnviando(true);
    try {
      await iniciarSesion(email.trim(), password);
      alIniciar();
    } catch (fallo) {
      // Aquí un 401 son credenciales erróneas, no una sesión caducada: vale el mensaje de la API.
      setError(fallo instanceof ApiError ? fallo.message : mensajeDeError(fallo));
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} noValidate className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="login-email">Correo</Label>
        <Input
          id="login-email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(evento) => setEmail(evento.target.value)}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="login-password">Contraseña</Label>
        <Input
          id="login-password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(evento) => setPassword(evento.target.value)}
        />
      </div>
      {error !== null && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" disabled={enviando}>
        Iniciar sesión
      </Button>
    </form>
  );
}
