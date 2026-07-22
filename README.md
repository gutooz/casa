# Chá de Casa Nova · Gustavo & Beatriz

Site de convite com confirmação de presença e **sorteio de presentes**: cada
convidado que confirma recebe na hora um item da lista cadastrada pelos noivos.

A identidade visual (cores, tipografia, ilustrações de utensílios e a arte dos
noivos) foi extraída do PDF original do convite — os recortes estão em
`public/arte/`.

Stack: **Next.js 16** (App Router) · **React 19** · **Tailwind v4** ·
**Postgres** · pronto para a **Vercel**.

## Rodando local

Precisa de um Postgres. O mais rápido é subir um em docker:

```bash
docker run -d --name cha-pg \
  -e POSTGRES_PASSWORD=cha -e POSTGRES_USER=cha -e POSTGRES_DB=cha \
  -p 55432:5432 postgres:17-alpine
```

Depois:

```bash
cp .env.example .env.local    # já vem apontando para o docker acima
npm install
npm run dev                   # http://localhost:3000
```

As tabelas são criadas sozinhas na primeira consulta — não há passo de migração.

Outros comandos:

```bash
npm run build                 # build de produção
npm start                     # sobe o build
npm run lint
npm run testar                # fluxo ponta a ponta (precisa do servidor no ar)
npm run testar:concorrencia   # confirma que o sorteio não estoura o estoque
```

## Páginas

| Rota                 | O que é                                                                                       |
| -------------------- | --------------------------------------------------------------------------------------------- |
| `/`                  | O convite: capa, boas-vindas, programação, paleta, inspiração, como fazer parte, Pix e o fecho |
| `/confirmar`         | Formulário de confirmação de presença                                                          |
| `/presente/[codigo]` | Revelação do presente sorteado — link permanente do convidado                                  |
| `/admin/login`       | Entrada da área dos noivos                                                                     |
| `/admin`             | Cadastro dos presentes e lista de confirmados                                                   |

## Área dos noivos

Login definido por variáveis de ambiente (`ADMIN_EMAIL` / `ADMIN_SENHA`).

No painel dá para cadastrar, editar e excluir presentes (nome, descrição, link
da loja, imagem e **quantas unidades** entram no sorteio), acompanhar quem
confirmou, abrir o link de presente de cada convidado, sortear de novo ou
remover alguém.

## Como o sorteio funciona

- Cada presente tem uma **quantidade**: quantos convidados podem tirar aquele item.
- Ao confirmar presença, o sistema sorteia entre os presentes que ainda têm
  unidade sobrando.
- A escolha roda dentro de uma transação com `pg_advisory_xact_lock`, que
  serializa os sorteios. Sem essa trava, confirmações simultâneas distribuem
  mais unidades do que existem — `npm run testar:concorrencia` demonstra os dois
  cenários (20 pessoas disputando 3 unidades: com a trava saem exatamente 3).
- O convidado é identificado pelo **e-mail**: se voltar e se cadastrar de novo,
  recebe o mesmo presente, nunca um segundo.
- Se a lista acabar, a confirmação é registrada normalmente e o convidado vê um
  recado explicando que os presentes já foram todos sorteados. O painel avisa
  quantos ficaram nessa situação, e o botão **resortear** resolve depois que
  novos itens forem cadastrados.

## Publicando na Vercel

O projeto é Next.js puro: **não precisa de `vercel.json`**.

**1. Crie o banco.** No painel da Vercel → aba *Storage* → *Marketplace* →
**Neon** (Postgres). Ao conectar ao projeto, a Vercel injeta `DATABASE_URL`
automaticamente. Serve qualquer Postgres gerenciado (Supabase, etc.) — basta
preencher a variável na mão.

> Use sempre a URL **pooled** do provedor (na Neon é o host com `-pooler`; no
> Supabase é a porta `6543`). Em serverless cada instância abre suas próprias
> conexões, e a URL direta esgota o limite do banco.

**2. Configure as variáveis** (Settings → Environment Variables):

| Variável                | Valor                                                             |
| ----------------------- | ----------------------------------------------------------------- |
| `DATABASE_URL`          | URL pooled do Postgres (a Neon preenche sozinha)                   |
| `ADMIN_EMAIL`           | `gustavo2912@gmail.com`                                            |
| `ADMIN_SENHA`           | **uma senha forte** — não deixe `1234` no ar                       |
| `SESSION_SECRET`        | valor aleatório, mín. 16 caracteres (obrigatório)                  |
| `NEXT_PUBLIC_PIX_CHAVE` | a chave Pix real dos noivos                                        |

Gere o segredo com:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**3. Faça o deploy:**

```bash
npm i -g vercel     # a CLI ainda não está instalada nesta máquina
vercel link
vercel env pull     # traz as variáveis para .env.local
vercel --prod
```

Ou conecte o repositório no painel da Vercel e cada push publica sozinho.

### Duas coisas importantes antes de publicar

- **`SESSION_SECRET` é obrigatório em produção.** Sem ele nenhuma sessão de
  admin é emitida nem aceita: o login não gera cookie e `/admin` volta para a
  tela de entrada. É proposital — o contrário seria cair num segredo conhecido,
  que qualquer pessoa poderia usar para forjar um cookie de administrador.
  A build e o convite público não são afetados; só a área dos noivos fica
  bloqueada até a variável ser configurada.
- **A senha `1234` só serve para testar.** Ela protege o painel que controla a
  lista de presentes; troque antes de divulgar o link.

## Detalhes técnicos

- **Banco:** Postgres via `pg`. Toda a camada fica em `lib/db.ts` — as funções
  exportadas são o único ponto de contato com o SQL.
- **Sessão do admin:** cookie `httpOnly` assinado com HMAC-SHA256, validade de
  12h, comparação em tempo constante. Cookie forjado é rejeitado (coberto por
  teste).
- **Imagens dos presentes:** `next.config.ts` libera qualquer host `https` no
  otimizador, porque os links vêm de lojas variadas coladas pelos noivos.
- **Formulários:** o React 19 limpa os campos quando uma action termina; as
  actions devolvem os valores enviados para reidratar o formulário, senão quem
  errasse o e-mail perderia tudo que digitou.
