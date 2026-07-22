"use client";

import { useState } from "react";

export default function BotaoPix({ chave }: { chave: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(chave);
    } catch {
      // Navegador sem permissão de área de transferência: o texto da chave
      // continua visível logo abaixo do botão para copiar na mão.
      return;
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2500);
  }

  return (
    <div className="mt-8 flex flex-col items-center gap-4">
      <button type="button" onClick={copiar} className="botao">
        {copiado ? "Chave copiada!" : "Faça um pix › clique aqui ‹"}
      </button>
      <p className="rounded-md bg-white px-4 py-2 text-sm tracking-wide text-marrom">
        {chave}
      </p>
    </div>
  );
}
