"use server";

import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  abrirSessao,
  credenciaisValidas,
  fecharSessao,
  sessaoAtiva,
} from "@/lib/auth";
import {
  atualizarProduto,
  criarProduto,
  removerConvidado,
  removerProduto,
  ressortear,
} from "@/lib/db";

export type EstadoLogin = { erro?: string };

export type ValoresProduto = {
  nome: string;
  descricao: string;
  link: string;
  imagem: string;
  quantidade: string;
};

export type EstadoProduto = {
  erro?: string;
  ok?: string;
  /** Muda a cada gravação bem-sucedida, para o painel distinguir dois
   *  salvamentos seguidos que devolvem a mesma mensagem. */
  token?: string;
  /** Reposto nos campos quando dá erro: o React 19 limpa o formulário
   *  assim que a action termina. */
  valores?: ValoresProduto;
};

export async function entrar(
  _anterior: EstadoLogin,
  dados: FormData,
): Promise<EstadoLogin> {
  const email = String(dados.get("email") ?? "");
  const senha = String(dados.get("senha") ?? "");

  if (!credenciaisValidas(email, senha)) {
    return { erro: "E-mail ou senha incorretos." };
  }

  await abrirSessao();
  redirect("/admin");
}

export async function sair() {
  await fecharSessao();
  redirect("/admin/login");
}

/** Toda ação de escrita revalida a sessão no servidor. */
async function exigirSessao() {
  if (!(await sessaoAtiva())) redirect("/admin/login");
}

export async function salvarProduto(
  _anterior: EstadoProduto,
  dados: FormData,
): Promise<EstadoProduto> {
  await exigirSessao();

  const idBruto = String(dados.get("id") ?? "").trim();
  const valores: ValoresProduto = {
    nome: String(dados.get("nome") ?? "").trim(),
    descricao: String(dados.get("descricao") ?? "").trim(),
    link: String(dados.get("link") ?? "").trim(),
    imagem: String(dados.get("imagem") ?? "").trim(),
    quantidade: String(dados.get("quantidade") ?? "1"),
  };
  const quantidade = Number(valores.quantidade);

  if (valores.nome.length < 2) return { erro: "Dê um nome ao presente.", valores };
  if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > 500) {
    return { erro: "A quantidade deve ser um número entre 1 e 500.", valores };
  }
  for (const [rotulo, url] of [
    ["link", valores.link],
    ["imagem", valores.imagem],
  ] as const) {
    if (url && !/^https?:\/\//i.test(url)) {
      return {
        erro: `O campo ${rotulo} precisa começar com http:// ou https://`,
        valores,
      };
    }
  }

  const campos = { ...valores, quantidade };

  try {
    if (idBruto) {
      await atualizarProduto(Number(idBruto), campos);
    } else {
      await criarProduto(campos);
    }
  } catch (erro) {
    console.error("Falha ao salvar produto:", erro);
    return { erro: "Não foi possível salvar o presente.", valores };
  }

  revalidatePath("/admin");
  return {
    ok: idBruto ? "Presente atualizado." : "Presente adicionado ao sorteio.",
    token: randomUUID(),
  };
}

export async function excluirProduto(dados: FormData) {
  await exigirSessao();
  await removerProduto(Number(dados.get("id")));
  revalidatePath("/admin");
}

export async function excluirConvidado(dados: FormData) {
  await exigirSessao();
  await removerConvidado(Number(dados.get("id")));
  revalidatePath("/admin");
}

export async function sortearDeNovo(dados: FormData) {
  await exigirSessao();
  await ressortear(Number(dados.get("id")));
  revalidatePath("/admin");
}
