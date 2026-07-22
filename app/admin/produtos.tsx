"use client";

import { useActionState, useRef, useState } from "react";
import { useFormStatus } from "react-dom";
import Image from "next/image";
import { excluirProduto, salvarProduto, type EstadoProduto } from "./acoes";
import BotaoConfirmar from "./botao-confirmar";
import type { ProdutoComSaldo } from "@/lib/db";

function Enviar({ editando }: { editando: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" className="botao" disabled={pending}>
      {pending ? "Salvando…" : editando ? "Salvar alterações" : "Adicionar ao sorteio"}
    </button>
  );
}

export default function Produtos({ produtos }: { produtos: ProdutoComSaldo[] }) {
  const [estado, acao] = useActionState<EstadoProduto, FormData>(salvarProduto, {});
  const [editando, setEditando] = useState<ProdutoComSaldo | null>(null);
  const formRef = useRef<HTMLFormElement>(null);

  // Ao salvar com sucesso, sai do modo edição — ajuste feito durante a
  // renderização, não em efeito. Os campos em si o React 19 já limpa sozinho
  // ao encerrar a action, devolvendo cada um ao defaultValue.
  const [tokenVisto, setTokenVisto] = useState<string | null>(null);
  if (estado.token && estado.token !== tokenVisto) {
    setTokenVisto(estado.token);
    if (editando) setEditando(null);
  }

  // Em caso de erro os valores enviados voltam para os campos; caso contrário
  // vale o item em edição (ou vazio, para um presente novo).
  const v = estado.valores;
  const inicial = {
    nome: v?.nome ?? editando?.nome ?? "",
    descricao: v?.descricao ?? editando?.descricao ?? "",
    link: v?.link ?? editando?.link ?? "",
    imagem: v?.imagem ?? editando?.imagem ?? "",
    quantidade: v?.quantidade ?? String(editando?.quantidade ?? 1),
  };

  function editar(p: ProdutoComSaldo) {
    setEditando(p);
    formRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  return (
    <div className="space-y-10">
      {/* ---- formulário ---- */}
      <form
        ref={formRef}
        action={acao}
        // Trocar a key ao alternar o item faz o React remontar os campos
        // com os defaultValue corretos.
        key={editando?.id ?? "novo"}
        className="rounded-lg border border-linha bg-white p-6 sm:p-8"
      >
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="display text-3xl">
            {editando ? "Editar presente" : "Novo presente"}
          </h2>
          {editando && (
            <button
              type="button"
              onClick={() => setEditando(null)}
              className="text-xs uppercase tracking-[0.14em] text-tan hover:text-marrom"
            >
              Cancelar
            </button>
          )}
        </div>

        {editando && <input type="hidden" name="id" value={editando.id} />}

        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="nome" className="rotulo">
              Nome do presente
            </label>
            <input
              id="nome"
              name="nome"
              required
              defaultValue={inicial.nome}
              className="campo mt-1"
              placeholder="Jogo de potes herméticos"
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="descricao" className="rotulo">
              Descrição (opcional)
            </label>
            <textarea
              id="descricao"
              name="descricao"
              rows={2}
              defaultValue={inicial.descricao}
              className="campo mt-1 resize-none"
              placeholder="Inox, 3 peças — de preferência na cor preta"
            />
          </div>

          <div>
            <label htmlFor="link" className="rotulo">
              Link da loja (opcional)
            </label>
            <input
              id="link"
              name="link"
              type="url"
              defaultValue={inicial.link}
              className="campo mt-1"
              placeholder="https://…"
            />
          </div>

          <div>
            <label htmlFor="imagem" className="rotulo">
              Link da imagem (opcional)
            </label>
            <input
              id="imagem"
              name="imagem"
              type="url"
              defaultValue={inicial.imagem}
              className="campo mt-1"
              placeholder="https://…/foto.jpg"
            />
          </div>

          <div>
            <label htmlFor="quantidade" className="rotulo">
              Quantas unidades
            </label>
            <input
              id="quantidade"
              name="quantidade"
              type="number"
              min={1}
              max={500}
              required
              defaultValue={inicial.quantidade}
              className="campo mt-1"
            />
            <p className="mt-2 text-xs text-tan-claro">
              Quantos convidados podem tirar este mesmo presente.
            </p>
          </div>
        </div>

        {(estado.erro || estado.ok) && (
          <p
            role="status"
            className={`mt-6 rounded-md px-4 py-3 text-sm ${
              estado.erro ? "bg-creme-fundo text-marrom" : "bg-creme text-marrom"
            }`}
          >
            {estado.erro ?? estado.ok}
          </p>
        )}

        <div className="mt-8">
          <Enviar editando={!!editando} />
        </div>
      </form>

      {/* ---- lista ---- */}
      <div>
        <h2 className="display text-3xl">Presentes no sorteio</h2>

        {produtos.length === 0 ? (
          <p className="mt-4 text-sm text-tan">
            Nenhum presente cadastrado ainda. Adicione o primeiro no formulário acima —
            sem itens na lista, quem confirmar presença não recebe sorteio.
          </p>
        ) : (
          <ul className="mt-6 space-y-3">
            {produtos.map((p) => (
              <li
                key={p.id}
                className="flex flex-wrap items-center gap-4 rounded-lg border border-linha bg-white p-4"
              >
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded bg-creme">
                  {p.imagem ? (
                    <Image
                      src={p.imagem}
                      alt=""
                      width={112}
                      height={112}
                      className="h-full w-full object-contain"
                    />
                  ) : (
                    <span className="text-lg text-tan-claro">🎁</span>
                  )}
                </div>

                <div className="min-w-[12rem] flex-1">
                  <p className="text-sm text-marrom">{p.nome}</p>
                  {p.descricao && (
                    <p className="mt-0.5 line-clamp-1 text-xs text-tan">{p.descricao}</p>
                  )}
                </div>

                <div className="text-right">
                  <p className="text-sm text-marrom">
                    {p.restantes} <span className="text-tan">de {p.quantidade}</span>
                  </p>
                  <p className="text-[0.65rem] uppercase tracking-[0.14em] text-tan-claro">
                    {p.restantes === 0 ? "esgotado" : "disponíveis"}
                  </p>
                </div>

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={() => editar(p)}
                    className="text-xs uppercase tracking-[0.14em] text-tan transition-colors hover:text-marrom"
                  >
                    Editar
                  </button>
                  <form action={excluirProduto}>
                    <input type="hidden" name="id" value={p.id} />
                    <BotaoConfirmar
                      pergunta={`Excluir "${p.nome}"? Quem já tirou este presente fica sem item sorteado.`}
                    >
                      Excluir
                    </BotaoConfirmar>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
