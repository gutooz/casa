import Image from "next/image";

/** Dimensões reais dos recortes feitos a partir do convite original. */
const ICONES = {
  liquidificador: { src: "/arte/ico-liquidificador.png", w: 199, h: 197 },
  chaleira: { src: "/arte/ico-chaleira.png", w: 182, h: 157 },
  ralador: { src: "/arte/ico-ralador.png", w: 119, h: 153 },
  tigelas: { src: "/arte/ico-tigelas.png", w: 181, h: 192 },
  batedeira: { src: "/arte/ico-batedeira.png", w: 169, h: 139 },
  colher: { src: "/arte/ico-colher.png", w: 103, h: 148 },
  mixer: { src: "/arte/ico-mixer.png", w: 209, h: 210 },
  xicara: { src: "/arte/ico-xicara.png", w: 200, h: 198 },
} as const;

export type NomeIcone = keyof typeof ICONES;

export function Icone({
  nome,
  className = "",
  largura = 100,
}: {
  nome: NomeIcone;
  className?: string;
  largura?: number;
}) {
  const { src, w, h } = ICONES[nome];
  return (
    <Image
      src={src}
      alt=""
      aria-hidden
      width={w}
      height={h}
      style={{ width: largura, height: "auto" }}
      className={className}
    />
  );
}

type Posicao = { nome: NomeIcone; classe: string; largura: number };

/**
 * Utensílios espalhados ao fundo, como no convite impresso.
 * Escondidos em telas estreitas para não competir com o conteúdo.
 */
export function Decoracao({ posicoes }: { posicoes: Posicao[] }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 hidden select-none overflow-hidden md:block"
    >
      {posicoes.map((p, i) => (
        <div key={i} className={`absolute opacity-70 ${p.classe}`}>
          <Icone nome={p.nome} largura={p.largura} />
        </div>
      ))}
    </div>
  );
}

export const DECOR_CAPA: Posicao[] = [
  { nome: "liquidificador", classe: "left-[4%] top-[30%]", largura: 104 },
  { nome: "tigelas", classe: "left-[3%] top-[56%]", largura: 96 },
  { nome: "colher", classe: "left-[9%] top-[76%]", largura: 58 },
  { nome: "xicara", classe: "left-[2%] top-[88%]", largura: 108 },
  { nome: "chaleira", classe: "right-[4%] top-[24%]", largura: 100 },
  { nome: "ralador", classe: "right-[3%] top-[46%]", largura: 76 },
  { nome: "batedeira", classe: "right-[4%] top-[66%]", largura: 96 },
  { nome: "mixer", classe: "right-[3%] top-[84%]", largura: 92 },
];

export const DECOR_LATERAL: Posicao[] = [
  { nome: "chaleira", classe: "left-[4%] top-[14%]", largura: 82 },
  { nome: "colher", classe: "left-[7%] bottom-[16%]", largura: 50 },
  { nome: "ralador", classe: "right-[5%] top-[20%]", largura: 66 },
  { nome: "xicara", classe: "right-[4%] bottom-[14%]", largura: 88 },
];
