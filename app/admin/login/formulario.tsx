"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { entrar, type EstadoLogin } from "../acoes";

function Enviar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="botao w-full" disabled={pending}>
      {pending ? "Entrando…" : "Entrar"}
    </button>
  );
}

export default function FormularioLogin() {
  const [estado, acao] = useActionState<EstadoLogin, FormData>(entrar, {});

  return (
    <form action={acao} className="mt-10 space-y-6">
      <div>
        <label htmlFor="email" className="rotulo">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="username"
          className="campo mt-1"
        />
      </div>

      <div>
        <label htmlFor="senha" className="rotulo">
          Senha
        </label>
        <input
          id="senha"
          name="senha"
          type="password"
          required
          autoComplete="current-password"
          className="campo mt-1"
        />
      </div>

      {estado.erro && (
        <p
          role="alert"
          className="rounded-md bg-white px-4 py-3 text-sm text-marrom shadow-[0_1px_10px_rgba(112,85,50,0.08)]"
        >
          {estado.erro}
        </p>
      )}

      <Enviar />
    </form>
  );
}
