import Link from "next/link";
import { Decoracao, DECOR_LATERAL } from "@/components/decoracao";
import Formulario from "./formulario";

export const metadata = {
  title: "Confirmar presença · Chá de Casa Nova",
};

export default function ConfirmarPage() {
  return (
    <main className="relative flex-1 overflow-hidden px-6 py-16">
      <Decoracao posicoes={DECOR_LATERAL} />

      <div className="relative mx-auto max-w-lg">
        <div className="text-center">
          <Link href="/" className="rotulo transition-colors hover:text-marrom">
            ← Voltar ao convite
          </Link>

          <h1 className="script mt-6 text-[2.8rem] leading-tight sm:text-5xl">
            Confirme sua presença
          </h1>

          <p className="corpo-alta mt-5 text-[0.78rem]">
            Assim que você confirmar, sorteamos na hora o presente que fica com você.
          </p>
        </div>

        <Formulario />
      </div>
    </main>
  );
}
