import Link from "next/link";
import { redirect } from "next/navigation";
import { sessaoAtiva } from "@/lib/auth";
import { listarConvidados, listarProdutos, resumo } from "@/lib/db";
import { excluirConvidado, sair, sortearDeNovo } from "./acoes";
import BotaoConfirmar from "./botao-confirmar";
import Produtos from "./produtos";

export const metadata = {
  title: "Área dos noivos · Chá de Casa Nova",
  robots: { index: false, follow: false },
};

function dataCurta(valor: Date | string) {
  const d = valor instanceof Date ? valor : new Date(valor);
  return Number.isNaN(d.getTime())
    ? String(valor)
    : d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

export default async function AdminPage() {
  if (!(await sessaoAtiva())) redirect("/admin/login");

  const [produtos, convidados, n] = await Promise.all([
    listarProdutos(),
    listarConvidados(),
    resumo(),
  ]);

  const cartoes = [
    { rotulo: "Confirmados", valor: n.convidados },
    { rotulo: "Pessoas no total", valor: n.pessoas },
    { rotulo: "Presentes cadastrados", valor: n.itens },
    { rotulo: "Unidades disponíveis", valor: n.disponiveis },
  ];

  return (
    <main className="flex-1 px-6 py-12">
      <div className="mx-auto max-w-4xl">
        <header className="flex flex-wrap items-end justify-between gap-4 border-b border-linha pb-6">
          <div>
            <h1 className="script text-4xl">Área dos noivos</h1>
            <p className="rotulo mt-2">Gustavo &amp; Beatriz · 23.10</p>
          </div>
          <div className="flex items-center gap-6">
            <Link href="/" className="rotulo transition-colors hover:text-marrom">
              Ver convite
            </Link>
            <form action={sair}>
              <button
                type="submit"
                className="text-xs uppercase tracking-[0.22em] text-tan transition-colors hover:text-marrom"
              >
                Sair
              </button>
            </form>
          </div>
        </header>

        {/* ---- números ---- */}
        <section className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {cartoes.map((c) => (
            <div key={c.rotulo} className="rounded-lg border border-linha bg-white p-4">
              <p className="script text-3xl leading-none">{c.valor}</p>
              <p className="mt-2 text-[0.65rem] uppercase tracking-[0.14em] text-tan">
                {c.rotulo}
              </p>
            </div>
          ))}
        </section>

        {n.semProduto > 0 && (
          <p className="mt-4 rounded-lg border border-linha bg-creme-fundo px-4 py-3 text-sm text-marrom">
            {n.semProduto}{" "}
            {n.semProduto === 1 ? "convidado confirmou" : "convidados confirmaram"} sem
            receber presente — a lista estava esgotada na hora. Cadastre mais itens e use
            “sortear de novo” na lista abaixo.
          </p>
        )}

        {/* ---- produtos ---- */}
        <section className="mt-12">
          <Produtos produtos={produtos} />
        </section>

        {/* ---- convidados ---- */}
        <section className="mt-16">
          <h2 className="display text-3xl">Convidados confirmados</h2>

          {convidados.length === 0 ? (
            <p className="mt-4 text-sm text-tan">Ninguém confirmou presença ainda.</p>
          ) : (
            <div className="mt-6 overflow-x-auto">
              <table className="w-full min-w-[46rem] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-linha">
                    {["Convidado", "Contato", "Acomp.", "Presente sorteado", "Em", ""].map(
                      (h) => (
                        <th
                          key={h}
                          className="pb-3 pr-4 text-[0.65rem] font-normal uppercase tracking-[0.14em] text-tan"
                        >
                          {h}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody>
                  {convidados.map((c) => (
                    <tr key={c.id} className="border-b border-linha/60 align-top">
                      <td className="py-4 pr-4">
                        <p className="text-marrom">{c.nome}</p>
                        {c.mensagem && (
                          <p className="mt-1 max-w-[16rem] text-xs italic text-tan">
                            “{c.mensagem}”
                          </p>
                        )}
                      </td>
                      <td className="py-4 pr-4 text-xs text-tan">
                        <p>{c.email}</p>
                        {c.telefone && <p className="mt-0.5">{c.telefone}</p>}
                      </td>
                      <td className="py-4 pr-4 text-marrom">{c.acompanhantes}</td>
                      <td className="py-4 pr-4">
                        {c.produto_nome ? (
                          <span className="text-marrom">{c.produto_nome}</span>
                        ) : (
                          <span className="text-tan-claro">— sem presente</span>
                        )}
                      </td>
                      <td className="py-4 pr-4 text-xs text-tan">
                        {dataCurta(c.criado_em)}
                      </td>
                      <td className="py-4">
                        <div className="flex items-center gap-3 whitespace-nowrap">
                          <Link
                            href={`/presente/${c.codigo}`}
                            className="text-xs uppercase tracking-[0.14em] text-tan transition-colors hover:text-marrom"
                          >
                            Link
                          </Link>
                          <form action={sortearDeNovo}>
                            <input type="hidden" name="id" value={c.id} />
                            <BotaoConfirmar
                              pergunta={`Sortear outro presente para ${c.nome}?`}
                            >
                              Resortear
                            </BotaoConfirmar>
                          </form>
                          <form action={excluirConvidado}>
                            <input type="hidden" name="id" value={c.id} />
                            <BotaoConfirmar
                              pergunta={`Remover ${c.nome} da lista de confirmados?`}
                            >
                              Remover
                            </BotaoConfirmar>
                          </form>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
