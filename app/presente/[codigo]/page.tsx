import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Decoracao, DECOR_LATERAL, Icone } from "@/components/decoracao";
import { buscarConvidadoPorCodigo } from "@/lib/db";

export const metadata = {
  title: "Seu presente · Chá de Casa Nova",
  robots: { index: false, follow: false },
};

export default async function PresentePage({
  params,
}: {
  params: Promise<{ codigo: string }>;
}) {
  const { codigo } = await params;
  const convidado = await buscarConvidadoPorCodigo(codigo);
  if (!convidado) notFound();

  const primeiroNome = convidado.nome.split(" ")[0];
  const { produto } = convidado;

  return (
    <main className="relative flex-1 overflow-hidden px-6 py-16">
      <Decoracao posicoes={DECOR_LATERAL} />

      <div className="relative mx-auto max-w-lg text-center">
        <p className="rotulo revelar">Presença confirmada</p>

        <h1 className="script revelar mt-4 text-[2.8rem] leading-tight sm:text-5xl">
          Obrigado, {primeiroNome}!
        </h1>

        <p
          className="corpo-alta revelar mt-5 text-[0.78rem]"
          style={{ animationDelay: "100ms" }}
        >
          {produto
            ? "O presente sorteado pra você foi:"
            : "Sua presença já está garantida!"}
        </p>

        {produto ? (
          <article
            className="revelar mt-8 rounded-lg bg-white p-8 shadow-[0_2px_24px_rgba(112,85,50,0.10)]"
            style={{ animationDelay: "220ms" }}
          >
            {produto.imagem && (
              <div className="mx-auto mb-6 flex h-44 w-44 items-center justify-center overflow-hidden rounded-md bg-creme">
                <Image
                  src={produto.imagem}
                  alt={produto.nome}
                  width={352}
                  height={352}
                  className="h-full w-full object-contain"
                />
              </div>
            )}

            <h2 className="display text-4xl leading-tight sm:text-5xl">{produto.nome}</h2>

            {produto.descricao && (
              <p className="mt-4 text-sm leading-relaxed text-marrom">
                {produto.descricao}
              </p>
            )}

            {produto.link && (
              <a
                href={produto.link}
                target="_blank"
                rel="noopener noreferrer"
                className="botao botao-vazado mt-7"
              >
                Ver produto
              </a>
            )}
          </article>
        ) : (
          <article
            className="revelar mt-8 rounded-lg bg-white p-8 shadow-[0_2px_24px_rgba(112,85,50,0.10)]"
            style={{ animationDelay: "220ms" }}
          >
            <div className="flex justify-center">
              <Icone nome="xicara" largura={96} />
            </div>
            <p className="mt-5 text-sm leading-relaxed text-marrom">
              Todos os presentes da lista já foram sorteados! Fique à vontade para trazer
              o que quiser — ou fale com a gente que a gente combina algo. O importante é
              você estar lá.
            </p>
          </article>
        )}

        <div
          className="revelar mt-10 rounded-lg border border-linha px-6 py-6 text-left"
          style={{ animationDelay: "320ms" }}
        >
          <p className="rotulo">Detalhes da sua confirmação</p>
          <dl className="mt-4 space-y-2 text-sm text-marrom">
            <div className="flex justify-between gap-4">
              <dt className="text-tan">Nome</dt>
              <dd className="text-right">{convidado.nome}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-tan">Acompanhantes</dt>
              <dd className="text-right">{convidado.acompanhantes}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-tan">Quando</dt>
              <dd className="text-right">23.10 · 15:00hs</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-tan">Onde</dt>
              <dd className="text-right">Rua Alegre, 123 — Cidade Brasileira</dd>
            </div>
          </dl>
        </div>

        <p
          className="revelar mt-6 text-xs leading-relaxed text-tan-claro"
          style={{ animationDelay: "380ms" }}
        >
          Salve este link nos favoritos para rever seu presente quando quiser.
        </p>

        <Link
          href="/"
          className="rotulo revelar mt-8 inline-block transition-colors hover:text-marrom"
          style={{ animationDelay: "420ms" }}
        >
          ← Voltar ao convite
        </Link>
      </div>
    </main>
  );
}
