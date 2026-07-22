import { chromium } from "playwright";

const BASE = "http://localhost:3000";
const SHOTS = process.env.SHOTS_DIR || "/tmp/cha-shots";
import { mkdirSync } from "node:fs";
mkdirSync(SHOTS, { recursive: true });

const erros = [];
const passos = [];

function ok(msg) {
  passos.push(`  ok  ${msg}`);
}
function falha(msg) {
  erros.push(msg);
  passos.push(`FALHA  ${msg}`);
}

async function foto(p, nome) {
  // rola a página inteira para disparar o lazy-load e espera todas as imagens
  await p.evaluate(async () => {
    const espera = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let y = 0; y < document.body.scrollHeight; y += window.innerHeight) {
      window.scrollTo(0, y);
      await espera(150);
    }
    // Fica parado no rodapé um instante: a última imagem só começa a baixar
    // quando o IntersectionObserver dela dispara.
    window.scrollTo(0, document.body.scrollHeight);
    await espera(800);
  });
  // Só cobra as imagens visíveis: as decorativas ficam em display:none no
  // celular e, por isso, nunca são baixadas — que é justamente o que queremos.
  await p
    .waitForFunction(
      () =>
        Array.from(document.images)
          .filter((i) => i.offsetParent !== null)
          .every((i) => i.complete && i.naturalWidth > 0),
      null,
      { timeout: 20000 },
    )
    .catch(async () => {
      const pend = await p.evaluate(() =>
        Array.from(document.images)
          .filter((i) => i.offsetParent !== null && (!i.complete || i.naturalWidth === 0))
          .map((i) => `${i.currentSrc || i.src} [w=${i.naturalWidth} complete=${i.complete}]`),
      );
      falha(`imagens visíveis não carregaram em ${nome}: ${JSON.stringify(pend, null, 1)}`);
    });
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.waitForTimeout(600);
  await p.screenshot({ path: `${SHOTS}/${nome}.png`, fullPage: true });
}

const navegador = await chromium.launch({ channel: "chrome" });
const ctx = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
const pg = await ctx.newPage();

pg.on("pageerror", (e) => falha(`erro de JS na página: ${e.message}`));
pg.on("console", (m) => {
  if (m.type() === "error") falha(`console.error: ${m.text().slice(0, 160)}`);
});

/* ---------- 1. admin: login ---------- */
await pg.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
if (!pg.url().includes("/admin/login")) falha(`/admin não redirecionou para o login (ficou em ${pg.url()})`);
else ok("/admin exige login");

// senha errada
await pg.fill("#email", "gustavo2912@gmail.com");
await pg.fill("#senha", "senha-errada");
await pg.click('button[type=submit]');
await pg.waitForSelector('[role=alert]', { timeout: 5000 }).catch(() => falha("senha errada não mostrou erro"));
if (pg.url().includes("/admin/login")) ok("senha errada é rejeitada");
else falha("senha errada deixou entrar!");

// senha certa
await pg.fill("#email", "gustavo2912@gmail.com");
await pg.fill("#senha", "1234");
await pg.click('button[type=submit]');
await pg.waitForURL(`${BASE}/admin`, { timeout: 8000 }).catch(() => falha("login válido não entrou no painel"));
if (pg.url() === `${BASE}/admin`) ok("login com as credenciais corretas funciona");

/* ---------- 2. admin: cadastrar produtos ---------- */
const PRESENTES = [
  { nome: "Jogo de potes herméticos", desc: "Vidro com tampa preta, 5 peças", qtd: "2" },
  { nome: "Panela de inox 24cm", desc: "Fundo triplo, com tampa de vidro", qtd: "1" },
  { nome: "Jogo de facas", desc: "6 peças em inox com suporte", qtd: "1" },
];

for (const p of PRESENTES) {
  await pg.fill("#nome", p.nome);
  await pg.fill("#descricao", p.desc);
  await pg.fill("#quantidade", p.qtd);
  await pg.click('button:has-text("Adicionar ao sorteio")');
  await pg.waitForSelector('[role=status]', { timeout: 8000 }).catch(() => falha(`sem retorno ao salvar "${p.nome}"`));
  await pg.waitForTimeout(400);
}

const textoAdmin = await pg.textContent("body");
for (const p of PRESENTES) {
  if (textoAdmin.includes(p.nome)) ok(`presente cadastrado: ${p.nome}`);
  else falha(`presente não apareceu na lista: ${p.nome}`);
}

await foto(pg, "admin-produtos");

/* ---------- 3. convidado: confirmar presença ---------- */
const anon = await navegador.newContext({ viewport: { width: 1280, height: 900 } });
const pgc = await anon.newPage();
pgc.on("pageerror", (e) => falha(`erro de JS no convidado: ${e.message}`));

await pgc.goto(`${BASE}/`, { waitUntil: "networkidle" });
await foto(pgc, "convite");
ok("convite carregou");

await pgc.click('a[href="/confirmar"]');
await pgc.waitForURL(`${BASE}/confirmar`);

// validação: e-mail sem TLD passa pelo HTML5 e tem que ser barrado no servidor
await pgc.fill("#nome", "Maria Souza");
await pgc.fill("#email", "maria@invalido");
await pgc.fill("#telefone", "(11) 98888-7777");
await pgc.fill("#acompanhantes", "2");
await pgc.fill("#mensagem", "Felicidades pros dois!");
await pgc.click('button[type=submit]');
await pgc.waitForSelector('[role=alert]', { timeout: 5000 }).catch(() => falha("e-mail inválido não foi barrado"));
if (pgc.url().includes("/confirmar")) ok("e-mail inválido é barrado no servidor");

// regressão: o React 19 limpa o formulário ao fim da action — os dados
// digitados têm que continuar lá para a pessoa poder corrigir e reenviar.
const preservados = await pgc.evaluate(() =>
  ["nome", "telefone", "acompanhantes", "mensagem"].map((id) => document.getElementById(id).value),
);
if (preservados.join("|") === "Maria Souza|(11) 98888-7777|2|Felicidades pros dois!")
  ok("campos preservados depois do erro de validação");
else falha(`formulário perdeu dados após o erro: ${JSON.stringify(preservados)}`);

// corrige só o e-mail e reenvia, como faria um convidado de verdade
await pgc.fill("#email", "maria@exemplo.com");
await pgc.click('button[type=submit]');
await pgc.waitForURL(/\/presente\//, { timeout: 8000 }).catch(() => falha("cadastro não redirecionou para o presente"));

const urlPresente = pgc.url();
const textoPresente = await pgc.textContent("body");
if (/Obrigado, Maria/.test(textoPresente)) ok("página do presente saúda o convidado");
else falha("página do presente não trouxe o nome");

const sorteado = PRESENTES.find((p) => textoPresente.includes(p.nome));
if (sorteado) ok(`presente sorteado e exibido: ${sorteado.nome}`);
else falha("nenhum presente foi sorteado para o convidado");

await foto(pgc, "presente");

/* ---------- 4. mesmo e-mail não ganha dois presentes ---------- */
await pgc.goto(`${BASE}/confirmar`, { waitUntil: "networkidle" });
await pgc.fill("#nome", "Maria Souza");
await pgc.fill("#email", "maria@exemplo.com");
await pgc.click('button[type=submit]');
await pgc.waitForURL(/\/presente\//, { timeout: 8000 }).catch(() => {});
if (pgc.url() === urlPresente) ok("recadastro com o mesmo e-mail devolve o mesmo presente");
else falha(`recadastro gerou outro presente (${urlPresente} -> ${pgc.url()})`);

/* ---------- 5. esgotar o estoque ---------- */
// 4 unidades no total; Maria levou 1. Mais 3 devem receber, o 4º fica sem.
const recebidos = [];
for (let i = 1; i <= 4; i++) {
  await pgc.goto(`${BASE}/confirmar`, { waitUntil: "networkidle" });
  await pgc.fill("#nome", `Convidado ${i}`);
  await pgc.fill("#email", `convidado${i}@exemplo.com`);
  await pgc.click('button[type=submit]');
  await pgc.waitForURL(/\/presente\//, { timeout: 8000 }).catch(() => falha(`convidado ${i} não confirmou`));
  const t = await pgc.textContent("body");
  recebidos.push(PRESENTES.some((p) => t.includes(p.nome)));
}

const comPresente = recebidos.filter(Boolean).length;
if (comPresente === 3) ok("estoque respeitado: os 3 restantes receberam presente");
else falha(`estoque furou: esperava 3 com presente, deu ${comPresente}`);

if (!recebidos[3]) ok("convidado extra vê a mensagem de lista esgotada");
else falha("convidado extra recebeu presente com a lista já esgotada");

await foto(pgc, "presente-esgotado");

/* ---------- 6. painel reflete os cadastros ---------- */
await pg.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
const painel = await pg.textContent("body");
if (painel.includes("maria@exemplo.com")) ok("convidado aparece no painel");
else falha("convidado não apareceu no painel");
if (painel.includes("Felicidades pros dois!")) ok("recado do convidado aparece no painel");
else falha("recado não apareceu no painel");

await foto(pg, "admin-convidados");

/* ---------- 7. sessão: cookie forjado não entra ---------- */
const forjado = await navegador.newContext();
await forjado.addCookies([
  { name: "cha_admin", value: `${Date.now() + 999999}.assinaturafalsa`, url: BASE },
]);
const pgf = await forjado.newPage();
await pgf.goto(`${BASE}/admin`, { waitUntil: "networkidle" });
if (pgf.url().includes("/admin/login")) ok("cookie de sessão forjado é rejeitado");
else falha("cookie forjado entrou no painel!");

/* ---------- mobile ---------- */
const mob = await navegador.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const pgm = await mob.newPage();
await pgm.goto(`${BASE}/`, { waitUntil: "networkidle" });
const overflow = await pgm.evaluate(() =>
  Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth),
);
if (overflow <= 1) ok("convite não rola na horizontal no celular");
else falha(`convite vaza ${overflow}px na horizontal no celular`);
await foto(pgm, "mobile");

await navegador.close();

console.log(passos.join("\n"));
console.log("\n" + (erros.length ? `${erros.length} FALHA(S)` : "TUDO PASSOU"));
process.exit(erros.length ? 1 : 0);
