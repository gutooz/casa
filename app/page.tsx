import Image from "next/image";
import Link from "next/link";
import { Decoracao, DECOR_CAPA, DECOR_LATERAL } from "@/components/decoracao";
import BotaoPix from "@/components/botao-pix";

/**
 * Chave Pix dos noivos. Sem `NEXT_PUBLIC_PIX_CHAVE` configurada, a seção mostra
 * um aviso em vez de uma chave chutada — dinheiro não pode ir para o lugar errado.
 */
const PIX = process.env.NEXT_PUBLIC_PIX_CHAVE?.trim();

const PROGRAMACAO = [
  { src: "/arte/prog-comer.png", w: 240, h: 240, texto: "Comer bem" },
  { src: "/arte/prog-brincadeiras.png", w: 234, h: 283, texto: "Brincadeiras" },
  { src: "/arte/prog-presentes.png", w: 221, h: 221, texto: "Abrir presentes" },
];

const PALETA = [
  { nome: "Branco", estilo: "bg-white border border-linha" },
  { nome: "Preto", estilo: "bg-[#141414]" },
  {
    nome: "Inox",
    estilo:
      "bg-[linear-gradient(135deg,#e8e8e8_0%,#fafafa_28%,#c4c4c4_52%,#f2f2f2_74%,#d6d6d6_100%)] border border-linha",
  },
  {
    nome: "Vidro",
    estilo:
      "bg-[linear-gradient(135deg,#f4f7f7_0%,#ffffff_38%,#e2eaea_62%,#f8fbfb_100%)] border border-linha",
  },
];

const PASSOS = [
  "Confirme sua presença aqui pelo site;",
  "Preencha seus dados no formulário;",
  "Na hora você descobre qual presente foi sorteado pra você;",
  "É só comprar onde preferir e trazer no dia — ou mandar entregar em casa.",
];

export default function Convite() {
  return (
    <main className="flex-1">
      {/* ---------------- capa ---------------- */}
      <section className="relative overflow-hidden px-6 pb-20 pt-16 sm:pt-20">
        <Decoracao posicoes={DECOR_CAPA} />

        <div className="relative mx-auto flex max-w-2xl flex-col items-center text-center">
          <h1 className="script surgir text-[2.7rem] leading-none min-[420px]:text-[3.4rem] sm:text-7xl">
            Chá de casa nova
          </h1>

          <p
            className="surgir mt-3 text-[1.35rem] font-light uppercase tracking-[0.2em] text-tan sm:text-[1.75rem]"
            style={{ animationDelay: "80ms" }}
          >
            Gustavo <span className="mx-1 text-tan-claro">&amp;</span> Beatriz
          </p>

          <div className="surgir mt-8 w-full max-w-md" style={{ animationDelay: "160ms" }}>
            <Image
              src="/arte/hero.png"
              alt="Gustavo e Beatriz, ilustrados como noivos"
              width={726}
              height={803}
              priority
              className="h-auto w-full"
            />
          </div>

          <div
            className="surgir mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-3"
            style={{ animationDelay: "240ms" }}
          >
            <span className="script text-5xl leading-none sm:text-6xl">23.10</span>
            <span className="corpo-alta text-left text-[0.78rem] leading-relaxed">
              Esperamos você!
              <br />
              Às 15:00hs
            </span>
          </div>

          <p
            className="surgir mt-6 text-sm leading-relaxed text-marrom"
            style={{ animationDelay: "300ms" }}
          >
            Rua Alegre, 123 —<br />
            Cidade Brasileira
          </p>

          <Link
            href="/confirmar"
            className="botao surgir mt-10"
            style={{ animationDelay: "360ms" }}
          >
            Confirmar presença
          </Link>
        </div>
      </section>

      {/* ---------------- bem vindo ---------------- */}
      <section className="border-t border-linha bg-creme-fundo px-6 py-20">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="script text-[2.6rem] leading-tight sm:text-5xl">
            Bem vindo ao
            <br />
            início do nosso lar!
          </h2>
          <p className="corpo-alta mt-8 text-[0.8rem] sm:text-[0.85rem]">
            É com muita alegria e gratidão a Deus que celebramos o início desta nova
            etapa em nossas vidas. Ficaremos muito felizes em compartilhar esse momento
            especial com você no{" "}
            <strong className="font-medium text-marrom">nosso chá de casa nova.</strong>
          </p>
        </div>
      </section>

      {/* ---------------- programação ---------------- */}
      <section className="relative overflow-hidden px-6 py-20">
        <Decoracao posicoes={DECOR_LATERAL} />

        <div className="relative mx-auto max-w-3xl">
          <h2 className="display text-center text-5xl sm:text-6xl">
            Programação do dia:
          </h2>

          <ul className="mt-12 grid gap-10 sm:grid-cols-3">
            {PROGRAMACAO.map((item) => (
              <li key={item.texto} className="flex flex-col items-center gap-4">
                <div className="h-44 w-44 overflow-hidden rounded-md bg-white shadow-[0_1px_14px_rgba(112,85,50,0.08)]">
                  <Image
                    src={item.src}
                    alt={item.texto}
                    width={item.w}
                    height={item.h}
                    className="h-full w-full object-cover"
                  />
                </div>
                <span className="text-sm text-marrom">{item.texto}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ---------------- paleta + inspiração ---------------- */}
      <section className="border-t border-linha bg-creme-fundo px-6 py-20">
        <div className="mx-auto max-w-3xl text-center">
          <h2 className="display text-5xl sm:text-6xl">Paleta de cores</h2>

          <ul className="mt-10 flex flex-wrap items-start justify-center gap-x-10 gap-y-8 sm:gap-x-16">
            {PALETA.map((cor) => (
              <li key={cor.nome} className="flex flex-col items-center gap-3">
                <span
                  className={`block h-20 w-20 rounded-full shadow-[0_1px_10px_rgba(112,85,50,0.10)] ${cor.estilo}`}
                />
                <span className="text-sm text-marrom">{cor.nome}</span>
              </li>
            ))}
          </ul>

          <h2 className="display mt-16 text-5xl sm:text-6xl">Inspiração:</h2>
          <div className="mt-8">
            <Image
              src="/arte/inspiracao.png"
              alt="Inspiração de presentes: potes, utensílios e panelas em inox, vidro, branco e preto"
              width={1166}
              height={716}
              className="h-auto w-full"
            />
          </div>
        </div>
      </section>

      {/* ---------------- como fazer parte ---------------- */}
      <section id="como-fazer-parte" className="px-6 py-20">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="display text-5xl sm:text-6xl">Como fazer parte?</h2>

          <p className="corpo-alta mt-6 text-[0.8rem]">
            Nossa lista de presentes é sorteada — cada convidado recebe o seu na hora da
            confirmação.
          </p>

          <ol className="mt-10 space-y-5 text-left">
            {PASSOS.map((passo, i) => (
              <li key={i} className="flex items-start gap-4">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-marrom text-sm text-creme">
                  {i + 1}
                </span>
                <span className="pt-1 text-sm leading-relaxed text-marrom">{passo}</span>
              </li>
            ))}
          </ol>

          <Link href="/confirmar" className="botao mt-12">
            Quero confirmar e ver meu presente
          </Link>
        </div>
      </section>

      {/* ---------------- pix ---------------- */}
      <section className="border-t border-linha bg-creme-fundo px-6 py-20">
        <div className="mx-auto max-w-xl text-center">
          <h2 className="display text-5xl sm:text-6xl">
            Quer contribuir de outra forma?
          </h2>

          <p className="corpo-alta mt-6 text-[0.8rem]">
            Nossa lista de presentes está acima. Mas, se quiser facilitar a vida (e
            evitar carregar panela), aceitamos um{" "}
            <strong className="font-medium text-marrom">Pix</strong>.
          </p>

          {PIX ? (
            <BotaoPix chave={PIX} />
          ) : (
            <p className="mt-8 rounded-md border border-linha bg-white px-5 py-4 text-sm leading-relaxed text-marrom">
              Chave Pix ainda não configurada — defina{" "}
              <code className="text-tan">NEXT_PUBLIC_PIX_CHAVE</code> nas variáveis de
              ambiente para liberar esta opção.
            </p>
          )}

          <div className="mt-10 flex justify-center">
            <Image
              src="/arte/prog-pix.png"
              alt=""
              aria-hidden
              width={351}
              height={349}
              className="h-40 w-40 rounded-md object-cover shadow-[0_1px_14px_rgba(112,85,50,0.08)]"
            />
          </div>
        </div>
      </section>

      {/* ---------------- fecho ---------------- */}
      <footer className="border-t border-linha px-6 py-16 text-center">
        <p className="script text-5xl leading-none">Esperamos você!</p>

        <div className="mt-10 flex items-center justify-center gap-4 text-4xl text-tan">
          <span className="font-light">G</span>
          <span className="h-10 w-px bg-linha" />
          <span className="font-light">B</span>
        </div>

        <p className="mt-4 text-sm uppercase tracking-[0.3em] text-tan">
          Gustavo &amp; Beatriz
        </p>
        <p className="rotulo mt-3">23.10 · 15:00hs · Rua Alegre, 123</p>

        <Link
          href="/admin"
          className="rotulo mt-8 inline-block text-tan-claro transition-colors hover:text-tan"
        >
          Área dos noivos
        </Link>
      </footer>
    </main>
  );
}
