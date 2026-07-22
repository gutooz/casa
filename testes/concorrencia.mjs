/**
 * Dispara vários cadastros ao mesmo tempo contra um estoque pequeno e confere
 * que o sorteio nunca entrega mais unidades do que existem.
 *
 * Reproduz exatamente a transação de `cadastrarConvidado` em lib/db.ts:
 * BEGIN -> pg_advisory_xact_lock -> escolhe disponível -> INSERT -> COMMIT.
 *
 *   node testes/concorrencia.mjs
 */
import { Pool } from "pg";
import { randomBytes, randomInt } from "node:crypto";

const URL = process.env.DATABASE_URL || "postgresql://cha:cha@localhost:55432/cha";
const TRAVA_SORTEIO = 89231023;
const ESTOQUE = 3;
const CANDIDATOS = 20;

const pool = new Pool({ connectionString: URL, max: CANDIDATOS });

async function cadastrar(i) {
  const cliente = await pool.connect();
  try {
    await cliente.query("BEGIN");
    await cliente.query("SELECT pg_advisory_xact_lock($1)", [TRAVA_SORTEIO]);

    const { rows } = await cliente.query(
      `SELECT p.id
         FROM produtos p
        WHERE p.quantidade >
              (SELECT COUNT(*) FROM convidados c WHERE c.produto_id = p.id)
        ORDER BY p.id`,
    );
    const escolhido = rows.length > 0 ? rows[randomInt(rows.length)].id : null;

    await cliente.query(
      `INSERT INTO convidados (nome, email, acompanhantes, produto_id, codigo)
       VALUES ($1, $2, 0, $3, $4)`,
      [`Corrida ${i}`, `corrida${i}@teste.com`, escolhido, randomBytes(9).toString("base64url")],
    );
    await cliente.query("COMMIT");
    return escolhido;
  } catch (erro) {
    await cliente.query("ROLLBACK").catch(() => {});
    throw erro;
  } finally {
    cliente.release();
  }
}

// estado limpo
await pool.query("DELETE FROM convidados");
await pool.query("DELETE FROM produtos");
const { rows: criado } = await pool.query(
  "INSERT INTO produtos (nome, quantidade) VALUES ($1, $2) RETURNING id",
  ["Panela única", ESTOQUE],
);

// todos ao mesmo tempo
const resultados = await Promise.all(
  Array.from({ length: CANDIDATOS }, (_, i) => cadastrar(i)),
);

const comPresente = resultados.filter((r) => r !== null).length;
const semPresente = resultados.length - comPresente;

const { rows: conferencia } = await pool.query(
  `SELECT p.quantidade,
          (SELECT COUNT(*) FROM convidados c WHERE c.produto_id = p.id)::int AS sorteados
     FROM produtos p WHERE p.id = $1`,
  [criado[0].id],
);
const { quantidade, sorteados } = conferencia[0];

console.log(`${CANDIDATOS} cadastros simultâneos disputando ${ESTOQUE} unidades`);
console.log(`  receberam presente : ${comPresente}`);
console.log(`  ficaram sem        : ${semPresente}`);
console.log(`  no banco           : ${sorteados} de ${quantidade}`);

await pool.query("DELETE FROM convidados");
await pool.query("DELETE FROM produtos");
await pool.end();

const ok = sorteados === ESTOQUE && comPresente === ESTOQUE;
console.log(ok ? "\nOK — estoque nunca foi estourado" : "\nFALHA — o sorteio passou do estoque");
process.exit(ok ? 0 : 1);
