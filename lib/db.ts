import "server-only";
import { Pool } from "pg";
import { randomBytes, randomInt } from "node:crypto";

export type Produto = {
  id: number;
  nome: string;
  descricao: string | null;
  link: string | null;
  imagem: string | null;
  quantidade: number;
  criado_em: Date;
};

export type ProdutoComSaldo = Produto & { sorteados: number; restantes: number };

export type Convidado = {
  id: number;
  nome: string;
  email: string;
  telefone: string | null;
  acompanhantes: number;
  mensagem: string | null;
  produto_id: number | null;
  codigo: string;
  criado_em: Date;
};

/* ------------------------------------------------------------------ */
/*  Conexão                                                            */
/* ------------------------------------------------------------------ */

const global_ = globalThis as unknown as {
  __chaPool?: Pool;
  __chaEsquema?: Promise<void>;
};

function pool(): Pool {
  if (global_.__chaPool) return global_.__chaPool;

  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL não definida. Crie um Postgres (Neon, Supabase…) e configure a variável.",
    );
  }

  const local = /@(localhost|127\.0\.0\.1|host\.docker\.internal)[:/]/.test(url);

  global_.__chaPool = new Pool({
    connectionString: url,
    // Em serverless cada instância mantém poucas conexões; use sempre a URL
    // "pooled" do provedor (Neon `-pooler`, Supabase porta 6543).
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
    ssl: local ? false : true,
  });

  return global_.__chaPool;
}

const ESQUEMA = `
  CREATE TABLE IF NOT EXISTS produtos (
    id         SERIAL PRIMARY KEY,
    nome       TEXT    NOT NULL,
    descricao  TEXT,
    link       TEXT,
    imagem     TEXT,
    quantidade INTEGER NOT NULL DEFAULT 1,
    criado_em  TIMESTAMPTZ NOT NULL DEFAULT now()
  );

  CREATE TABLE IF NOT EXISTS convidados (
    id            SERIAL PRIMARY KEY,
    nome          TEXT    NOT NULL,
    email         TEXT    NOT NULL UNIQUE,
    telefone      TEXT,
    acompanhantes INTEGER NOT NULL DEFAULT 0,
    mensagem      TEXT,
    produto_id    INTEGER REFERENCES produtos(id) ON DELETE SET NULL,
    codigo        TEXT    NOT NULL UNIQUE,
    criado_em     TIMESTAMPTZ NOT NULL DEFAULT now()
  );

  CREATE INDEX IF NOT EXISTS idx_convidados_produto ON convidados(produto_id);
`;

/** Cria as tabelas na primeira consulta de cada instância. */
function esquema(): Promise<void> {
  global_.__chaEsquema ??= pool()
    .query(ESQUEMA)
    .then(() => undefined)
    .catch((erro) => {
      global_.__chaEsquema = undefined; // permite nova tentativa
      throw erro;
    });
  return global_.__chaEsquema;
}

async function consultar<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  await esquema();
  const { rows } = await pool().query(sql, params);
  return rows as T[];
}

/** Trava usada para serializar os sorteios (o número em si é arbitrário). */
const TRAVA_SORTEIO = 892_310_23;

/* ------------------------------------------------------------------ */
/*  Produtos                                                           */
/* ------------------------------------------------------------------ */

export async function listarProdutos(): Promise<ProdutoComSaldo[]> {
  const linhas = await consultar<Produto & { sorteados: string }>(
    `SELECT p.*,
            (SELECT COUNT(*) FROM convidados c WHERE c.produto_id = p.id) AS sorteados
       FROM produtos p
      ORDER BY p.criado_em DESC, p.id DESC`,
  );

  return linhas.map((p) => {
    const sorteados = Number(p.sorteados);
    return { ...p, sorteados, restantes: Math.max(0, p.quantidade - sorteados) };
  });
}

export async function criarProduto(dados: {
  nome: string;
  descricao?: string | null;
  link?: string | null;
  imagem?: string | null;
  quantidade: number;
}) {
  await consultar(
    `INSERT INTO produtos (nome, descricao, link, imagem, quantidade)
     VALUES ($1, $2, $3, $4, $5)`,
    [
      dados.nome,
      dados.descricao || null,
      dados.link || null,
      dados.imagem || null,
      dados.quantidade,
    ],
  );
}

export async function atualizarProduto(
  id: number,
  dados: {
    nome: string;
    descricao?: string | null;
    link?: string | null;
    imagem?: string | null;
    quantidade: number;
  },
) {
  await consultar(
    `UPDATE produtos
        SET nome = $1, descricao = $2, link = $3, imagem = $4, quantidade = $5
      WHERE id = $6`,
    [
      dados.nome,
      dados.descricao || null,
      dados.link || null,
      dados.imagem || null,
      dados.quantidade,
      id,
    ],
  );
}

export async function removerProduto(id: number) {
  await consultar("DELETE FROM produtos WHERE id = $1", [id]);
}

export async function buscarProduto(id: number): Promise<Produto | null> {
  const [p] = await consultar<Produto>("SELECT * FROM produtos WHERE id = $1", [id]);
  return p ?? null;
}

/* ------------------------------------------------------------------ */
/*  Convidados e sorteio                                               */
/* ------------------------------------------------------------------ */

export async function listarConvidados(): Promise<
  (Convidado & { produto_nome: string | null })[]
> {
  return consultar(
    `SELECT c.*, p.nome AS produto_nome
       FROM convidados c
       LEFT JOIN produtos p ON p.id = c.produto_id
      ORDER BY c.criado_em DESC, c.id DESC`,
  );
}

export async function buscarConvidadoPorEmail(
  email: string,
): Promise<Convidado | null> {
  const [c] = await consultar<Convidado>(
    "SELECT * FROM convidados WHERE email = $1",
    [email.trim().toLowerCase()],
  );
  return c ?? null;
}

export async function buscarConvidadoPorCodigo(
  codigo: string,
): Promise<(Convidado & { produto: Produto | null }) | null> {
  const [c] = await consultar<Convidado>(
    "SELECT * FROM convidados WHERE codigo = $1",
    [codigo],
  );
  if (!c) return null;
  return { ...c, produto: c.produto_id ? await buscarProduto(c.produto_id) : null };
}

/**
 * Sorteia um presente ainda disponível e cadastra o convidado.
 *
 * Roda dentro de uma transação com trava de aviso: dois cadastros simultâneos
 * são serializados, então nunca se distribuem mais unidades do que existem.
 */
export async function cadastrarConvidado(dados: {
  nome: string;
  email: string;
  telefone?: string | null;
  acompanhantes: number;
  mensagem?: string | null;
}): Promise<{ codigo: string; jaExistia: boolean }> {
  const email = dados.email.trim().toLowerCase();

  const existente = await buscarConvidadoPorEmail(email);
  if (existente) return { codigo: existente.codigo, jaExistia: true };

  const codigo = randomBytes(9).toString("base64url");

  await esquema();
  const cliente = await pool().connect();
  try {
    await cliente.query("BEGIN");
    await cliente.query("SELECT pg_advisory_xact_lock($1)", [TRAVA_SORTEIO]);

    const { rows } = await cliente.query<{ id: number }>(
      `SELECT p.id
         FROM produtos p
        WHERE p.quantidade >
              (SELECT COUNT(*) FROM convidados c WHERE c.produto_id = p.id)
        ORDER BY p.id`,
    );

    const escolhido = rows.length > 0 ? rows[randomInt(rows.length)].id : null;

    await cliente.query(
      `INSERT INTO convidados
         (nome, email, telefone, acompanhantes, mensagem, produto_id, codigo)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        dados.nome.trim(),
        email,
        dados.telefone?.trim() || null,
        dados.acompanhantes,
        dados.mensagem?.trim() || null,
        escolhido,
        codigo,
      ],
    );

    await cliente.query("COMMIT");
  } catch (erro) {
    await cliente.query("ROLLBACK").catch(() => {});

    // Corrida entre a checagem por e-mail e o INSERT: alguém com o mesmo
    // e-mail entrou primeiro. Devolvemos o cadastro que venceu.
    if ((erro as { code?: string }).code === "23505") {
      const dono = await buscarConvidadoPorEmail(email);
      if (dono) return { codigo: dono.codigo, jaExistia: true };
    }
    throw erro;
  } finally {
    cliente.release();
  }

  return { codigo, jaExistia: false };
}

export async function removerConvidado(id: number) {
  await consultar("DELETE FROM convidados WHERE id = $1", [id]);
}

/** Devolve o presente do convidado ao sorteio e tira outro no lugar. */
export async function ressortear(id: number): Promise<boolean> {
  await esquema();
  const cliente = await pool().connect();
  try {
    await cliente.query("BEGIN");
    await cliente.query("SELECT pg_advisory_xact_lock($1)", [TRAVA_SORTEIO]);

    const atual = await cliente.query<{ produto_id: number | null }>(
      "SELECT produto_id FROM convidados WHERE id = $1",
      [id],
    );
    if (atual.rowCount === 0) {
      await cliente.query("ROLLBACK");
      return false;
    }

    const { rows } = await cliente.query<{ id: number }>(
      `SELECT p.id
         FROM produtos p
        WHERE p.quantidade >
              (SELECT COUNT(*) FROM convidados c
                WHERE c.produto_id = p.id AND c.id <> $1)
        ORDER BY p.id`,
      [id],
    );

    const opcoes = rows.filter((p) => p.id !== atual.rows[0].produto_id);
    if (opcoes.length === 0) {
      await cliente.query("ROLLBACK");
      return false;
    }

    await cliente.query("UPDATE convidados SET produto_id = $1 WHERE id = $2", [
      opcoes[randomInt(opcoes.length)].id,
      id,
    ]);
    await cliente.query("COMMIT");
    return true;
  } catch (erro) {
    await cliente.query("ROLLBACK").catch(() => {});
    throw erro;
  } finally {
    cliente.release();
  }
}

export async function resumo() {
  const [c] = await consultar<{
    total: string;
    acompanhantes: string;
    sem_produto: string;
    sorteados: string;
  }>(
    `SELECT COUNT(*)                                                  AS total,
            COALESCE(SUM(acompanhantes), 0)                           AS acompanhantes,
            COUNT(*) FILTER (WHERE produto_id IS NULL)                AS sem_produto,
            COUNT(*) FILTER (WHERE produto_id IS NOT NULL)            AS sorteados
       FROM convidados`,
  );

  const [p] = await consultar<{ itens: string; unidades: string }>(
    "SELECT COUNT(*) AS itens, COALESCE(SUM(quantidade), 0) AS unidades FROM produtos",
  );

  const convidados = Number(c.total);
  return {
    convidados,
    pessoas: convidados + Number(c.acompanhantes),
    semProduto: Number(c.sem_produto),
    itens: Number(p.itens),
    unidades: Number(p.unidades),
    disponiveis: Math.max(0, Number(p.unidades) - Number(c.sorteados)),
  };
}
