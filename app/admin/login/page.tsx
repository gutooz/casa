import { redirect } from "next/navigation";
import Link from "next/link";
import { sessaoAtiva } from "@/lib/auth";
import FormularioLogin from "./formulario";

export const metadata = {
  title: "Entrar · Área dos noivos",
  robots: { index: false, follow: false },
};

export default async function LoginPage() {
  if (await sessaoAtiva()) redirect("/admin");

  return (
    <main className="flex flex-1 items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm">
        <div className="text-center">
          <h1 className="script text-4xl">Área dos noivos</h1>
          <p className="corpo-alta mt-4 text-[0.72rem]">
            Cadastre os presentes que vão para o sorteio
          </p>
        </div>

        <FormularioLogin />

        <p className="mt-10 text-center">
          <Link href="/" className="rotulo transition-colors hover:text-marrom">
            ← Voltar ao convite
          </Link>
        </p>
      </div>
    </main>
  );
}
