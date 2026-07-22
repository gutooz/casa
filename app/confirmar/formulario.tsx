"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { confirmarPresenca, type EstadoFormulario } from "./acoes";

function Enviar() {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="botao w-full sm:w-auto" disabled={pending}>
      {pending ? "Sorteando…" : "Confirmar e ver meu presente"}
    </button>
  );
}

export default function Formulario() {
  const [estado, acao] = useActionState<EstadoFormulario, FormData>(confirmarPresenca, {});

  // Quando a action volta com erro, o React limpa o formulário e devolve cada
  // campo ao seu defaultValue — então repomos aqui o que já tinha sido digitado.
  const v = estado.valores;

  return (
    <form action={acao} className="mt-10 space-y-6 text-left">
      <div>
        <label htmlFor="nome" className="rotulo">
          Nome completo
        </label>
        <input
          id="nome"
          name="nome"
          required
          autoComplete="name"
          defaultValue={v?.nome ?? ""}
          className="campo mt-1"
          placeholder="Como podemos te chamar?"
        />
      </div>

      <div>
        <label htmlFor="email" className="rotulo">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          defaultValue={v?.email ?? ""}
          className="campo mt-1"
          placeholder="voce@email.com"
        />
        <p className="mt-2 text-xs text-tan-claro">
          Guardamos o seu presente por aqui — use o mesmo e-mail se voltar depois.
        </p>
      </div>

      <div className="grid gap-6 sm:grid-cols-2">
        <div>
          <label htmlFor="telefone" className="rotulo">
            Telefone (opcional)
          </label>
          <input
            id="telefone"
            name="telefone"
            type="tel"
            autoComplete="tel"
            defaultValue={v?.telefone ?? ""}
            className="campo mt-1"
            placeholder="(00) 00000-0000"
          />
        </div>

        <div>
          <label htmlFor="acompanhantes" className="rotulo">
            Acompanhantes
          </label>
          <input
            id="acompanhantes"
            name="acompanhantes"
            type="number"
            min={0}
            max={10}
            defaultValue={v?.acompanhantes ?? "0"}
            className="campo mt-1"
          />
        </div>
      </div>

      <div>
        <label htmlFor="mensagem" className="rotulo">
          Recado pros noivos (opcional)
        </label>
        <textarea
          id="mensagem"
          name="mensagem"
          rows={3}
          defaultValue={v?.mensagem ?? ""}
          className="campo mt-1 resize-none"
          placeholder="Deixe um carinho aqui…"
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

      <div className="pt-2">
        <Enviar />
      </div>
    </form>
  );
}
