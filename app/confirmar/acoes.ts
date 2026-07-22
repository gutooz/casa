"use server";

import { redirect } from "next/navigation";
import { cadastrarConvidado } from "@/lib/db";

export type ValoresFormulario = {
  nome: string;
  email: string;
  telefone: string;
  acompanhantes: string;
  mensagem: string;
};

export type EstadoFormulario = {
  erro?: string;
  /** Devolvido junto com o erro: o React 19 limpa o formulário quando a
   *  action termina, então reidratamos os campos com o que já foi digitado. */
  valores?: ValoresFormulario;
};

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function confirmarPresenca(
  _anterior: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const valores: ValoresFormulario = {
    nome: String(dados.get("nome") ?? "").trim(),
    email: String(dados.get("email") ?? "").trim(),
    telefone: String(dados.get("telefone") ?? "").trim(),
    acompanhantes: String(dados.get("acompanhantes") ?? "0"),
    mensagem: String(dados.get("mensagem") ?? "").trim(),
  };

  const acompanhantes = Number(valores.acompanhantes);

  if (valores.nome.length < 2) {
    return { erro: "Conta pra gente o seu nome completo.", valores };
  }
  if (!EMAIL_RE.test(valores.email)) {
    return { erro: "Confere o e-mail — ele parece incompleto.", valores };
  }
  if (!Number.isInteger(acompanhantes) || acompanhantes < 0 || acompanhantes > 10) {
    return { erro: "O número de acompanhantes deve ficar entre 0 e 10.", valores };
  }

  let codigo: string;
  try {
    ({ codigo } = await cadastrarConvidado({
      nome: valores.nome,
      email: valores.email,
      telefone: valores.telefone,
      acompanhantes,
      mensagem: valores.mensagem,
    }));
  } catch (erro) {
    console.error("Falha ao cadastrar convidado:", erro);
    return { erro: "Não conseguimos salvar sua confirmação. Tente de novo.", valores };
  }

  // Fora do try: redirect() sinaliza por exceção e não pode ser capturado acima.
  redirect(`/presente/${codigo}`);
}
