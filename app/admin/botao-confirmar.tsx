"use client";

import { useFormStatus } from "react-dom";

export default function BotaoConfirmar({
  children,
  pergunta,
  className = "",
}: {
  children: React.ReactNode;
  pergunta: string;
  className?: string;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!confirm(pergunta)) e.preventDefault();
      }}
      className={`text-xs uppercase tracking-[0.14em] text-tan transition-colors hover:text-marrom disabled:opacity-50 ${className}`}
    >
      {pending ? "…" : children}
    </button>
  );
}
