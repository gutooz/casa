import "server-only";
import { cookies } from "next/headers";
import { createHmac, timingSafeEqual } from "node:crypto";

const COOKIE = "cha_admin";
const DURACAO_H = 12;

const EMAIL = (process.env.ADMIN_EMAIL ?? "gustavo2912@gmail.com").toLowerCase();
const SENHA = process.env.ADMIN_SENHA ?? "1234";

/**
 * Segredo que assina o cookie de sessão. Um valor conhecido deixaria qualquer
 * pessoa forjar uma sessão de admin, então em produção ele é obrigatório.
 *
 * A checagem é feita no uso, e não na carga do módulo, de propósito: avaliada
 * na importação ela quebraria o `next build` (que roda com NODE_ENV=production)
 * e impediria até o convite público de ser publicado. Assim a build passa, o
 * convite vai ao ar e só a área dos noivos falha — fechada — até a variável
 * ser configurada.
 */
function segredo(): string {
  const definido = process.env.SESSION_SECRET;
  if (definido && definido.length >= 16) return definido;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET ausente ou muito curto. Gere um valor com " +
        '`node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"` ' +
        "e configure a variável de ambiente antes de publicar.",
    );
  }
  return "segredo-de-desenvolvimento-nao-use-em-producao";
}

function assinar(dados: string) {
  return createHmac("sha256", segredo()).update(dados).digest("base64url");
}

function comparar(a: string, b: string) {
  const ba = Buffer.from(a);
  const bb = Buffer.from(b);
  return ba.length === bb.length && timingSafeEqual(ba, bb);
}

export function credenciaisValidas(email: string, senha: string) {
  // Compara os dois campos sempre, para não vazar qual deles falhou pelo tempo.
  const okEmail = comparar(email.trim().toLowerCase(), EMAIL);
  const okSenha = comparar(senha, SENHA);
  return okEmail && okSenha;
}

export async function abrirSessao() {
  const expira = Date.now() + DURACAO_H * 60 * 60 * 1000;
  const corpo = String(expira);
  const jar = await cookies();
  jar.set(COOKIE, `${corpo}.${assinar(corpo)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: DURACAO_H * 60 * 60,
  });
}

export async function fecharSessao() {
  (await cookies()).delete(COOKIE);
}

export async function sessaoAtiva() {
  const valor = (await cookies()).get(COOKIE)?.value;
  if (!valor) return false;

  const separador = valor.lastIndexOf(".");
  if (separador < 1) return false;

  const corpo = valor.slice(0, separador);
  const assinatura = valor.slice(separador + 1);
  if (!comparar(assinatura, assinar(corpo))) return false;

  const expira = Number(corpo);
  return Number.isFinite(expira) && Date.now() < expira;
}
