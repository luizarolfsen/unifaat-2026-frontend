# IA e Servidor MCP

**TF da Aula 12 · Frontend · UNIFAAT 2026.2 · Prof. Luan Lourenço**

Este arquivo é a descrição do TF. Link deste TF (por extenso):
https://github.com/luan-tavares/unifaat-2026-frontend/tree/main/aulas/12

**Prazo de entrega: 07/12/2026** (até a próxima aula).

---

## Objetivo

Na aula o projeto ganhou um **servidor MCP** (`_mcp.js`, container `nodemcp`,
porta 3003) com cinco **Tools** (`ranking_do_chat`, `ultimas_mensagens`,
`listar_tarefas`, `listar_usuarios` e `pesquisar_wikipedia`). A Tool é a nova unidade de execução, ao lado de Controller,
Event, Job e Command, e a `description` dela é o **prompt da Tool**.

No TF você faz três coisas em cima desse mesmo servidor:

1. **Criar uma Tool nova**, `buscar_mensagens`, reaproveitando um Service.
2. **Provar que a `description` decide**: escrever uma versão vaga e uma
   completa e ver qual a IA escolhe.
3. **Conectar o servidor no seu harness** e registrar o `tools/list` e o
   `tools/call` funcionando.

Como nas Aulas 10 e 11, **não há app novo**: o código muda **dentro do projeto
do curso** (`src/`), na sua branch do fork.

## Antes de começar

Atualize o projeto (veja "Já tinha o projeto? Atualizando" no README da raiz),
suba tudo e confira o que a aula entregou:

```sh
docker compose up -d --build
```

- o container `nodemcp` está de pé (`docker compose ps`)
- `POST http://localhost:3003/mcp` responde ao `tools/list` com as 5 Tools
  (o comando `curl` está no `briefing.md`, seção 9.6)

Se algum desses não funciona, resolva antes de começar. Releia o `briefing.md`
desta aula (Tool, Service compartilhado, `description` como prompt, local x
externo).

## O que o TF pede

### 1. Tool `buscar_mensagens`

Crie a Tool que **procura mensagens do chat por palavra**, por exemplo
"alguém falou de docker?".

- ✅ Arquivo `src/app/Tools/BuscarMensagensTool.js`, com `createTool`, igual às
  Tools da aula (o `loadTools` já a registra sozinho)
- ✅ Nome em `snake_case`: `buscar_mensagens`
- ✅ Argumento `termo` (texto, obrigatório): a palavra ou trecho procurado, com
  `.describe()`
- ✅ Argumento `limite` (inteiro de 1 a 50, padrão 10), com `.describe()`
- ✅ A busca **ignora maiúsculas e minúsculas** (`Op.iLike` do Sequelize)
- ✅ A consulta fica em um **Service** novo (`src/app/Services/`), nunca dentro
  da Tool: a Tool só valida a entrada e chama o Service
- ✅ Devolve `autor`, `mensagem` e `horário`, da mais nova para a mais antiga
- ✅ Termo sem resultado devolve **lista vazia**, não erro
- ✅ `description` completa, com as **cinco partes** da seção 9.3 do briefing: o
  que faz, quando usar (com **palavras-chave**), o que retorna, o que **não**
  faz e o argumento descrito

### 2. A `description` decide

Vale mais do que o código. Escreva **duas versões** da `description` da mesma
Tool:

- **vaga**, de uma linha (ex.: "busca mensagens");
- **completa**, a entregue na parte 1.

Troque uma pela outra no código, reinicie o `nodemcp` e faça no harness
**5 perguntas** em linguagem natural, **sem citar o nome da Tool**. Misture:

- 3 perguntas em que a Tool **deveria** ser usada, com palavras diferentes
  (ex.: "alguém comentou sobre redis?", "procura o que falaram de prova");
- 1 pergunta que **deveria** usar `ultimas_mensagens`, não a nova;
- 1 pergunta que **não** tem Tool nenhuma (ex.: "qual a capital da França?").

Monte uma tabela no `tf.md` com a pergunta, a Tool que a IA escolheu com cada
versão e se acertou.

### 3. Conectar no harness

Conecte o `nodemcp` ao seu harness (Claude Code, Cursor, Kiro, o que você
usar), com o comando do `briefing.md` (seção 9.6).

- ✅ Print do harness listando as **6 Tools** (as 5 da aula mais a sua)
- ✅ Print de uma pergunta sua sendo respondida com a `buscar_mensagens`, com a
  chamada da Tool visível
- ✅ Os prints ficam dentro do diretório do TF (ver "Como entregar")

Responda no `tf.md`:

- **Por que a consulta fica no Service e não dentro da Tool?** (dica: quem mais
  poderia precisar dela, como o Controller do `ReportController`)
- **Por que o servidor MCP não tem IA e quem escolhe a Tool é o agente?**
  (dica: o MCP é passivo, só responde `tools/list` e `tools/call`)

## Regras de código

- ✅ Tool só valida e delega; a consulta fica no **Service**
- ✅ Todo argumento com `zod` e `.describe()`
- ✅ Erro devolvido ao agente como resultado (`isError`), sem derrubar o servidor
- ✅ Booleano com prefixo `is`
- ✅ Sem `else` / `else if` (early return ou valor padrão antes do `if`)
- ❌ Nada de SQL montado concatenando o termo (use o Sequelize ou parâmetro)
- ❌ Nenhuma Tool que **escreva** no banco neste TF (só leitura)
- ❌ Não commitar `.env`

## Como entregar

A branch **tem que se chamar `RA-tf-12`**: o seu RA, `-tf-` e o número do TF
com 2 dígitos. Exemplo para o RA `1234567`: `1234567-tf-12`.

**Sem a branch com esse nome, o TF vale ZERO.**

1. Fazer o **fork** do repositório do professor e clonar o **seu fork**
   (veja a documentação "Fluxo Git do aluno").
2. Atualizar o `main` e criar a branch do TF a partir dele:

```sh
git switch main
git pull --ff-only upstream main
git switch -c 1234567-tf-12
```

3. Fazer as 3 partes **no próprio projeto** e, na **raiz do repositório**,
   criar um diretório com **exatamente o mesmo nome da branch**, só com o
   `tf.md`:

```text
1234567-tf-12/
└── tf.md
```

4. Criar o `tf.md` com o seu **nome**, o seu **RA**, o seu **GitHub** (link do
   perfil, por extenso) e as **respostas** e a **tabela** pedidas acima:

```text
Nome: Maria da Silva
RA: 1234567
GitHub: https://github.com/maria-silva

Tool: buscar_mensagens
Por que no Service: ...
Por que o servidor não tem IA: ...

| Pergunta | Description vaga | Description completa |
| -------- | ---------------- | -------------------- |
| ...      | ...              | ...                  |
```

5. Commitar e enviar para o **seu fork** (sem `node_modules` e **sem o
   `.env`**):

```sh
git add -A
git commit -m "TF-12"
git push -u origin 1234567-tf-12
```

6. Abrir o **Pull Request no repositório do professor**
   (`luan-tavares/unifaat-2026-frontend`). O PR **nasce no repositório do
   professor** (o *base*) e traz a sua branch do **seu fork** (o *head*).

   **Pelo navegador** (troque `SEU-USUARIO` pelo seu usuário do GitHub):

```text
https://github.com/luan-tavares/unifaat-2026-frontend/compare/main...SEU-USUARIO:1234567-tf-12?expand=1
```

   **Ou pelo terminal** (GitHub CLI):

```sh
gh pr create \
  --repo luan-tavares/unifaat-2026-frontend \
  --base main \
  --head SEU-USUARIO:1234567-tf-12 \
  --title "TF-12 · 1234567 · Maria da Silva" \
  --body-file 1234567-tf-12/tf.md
```

   - **Título do PR:** `TF-12 · RA · Nome`
   - **Descrição:** o conteúdo do seu `tf.md`
   - **Conferir:** a página do PR mostra `luan-tavares:main ← SEU-USUARIO:1234567-tf-12`

O PR nunca será mergeado: o professor o fecha depois de corrigir. A entrega
termina no Pull Request: **não há formulário**.

## Como conferir antes de entregar

- A branch no GitHub se chama `RA-tf-12` (com o **seu** RA) e existe o
  diretório de mesmo nome com o `tf.md` e os prints
- `docker compose up -d --build` sobe tudo, sem container em *restarting*
- O `tools/list` (curl da seção 9.6) devolve **6 Tools**, uma delas
  `buscar_mensagens`, com a `description` completa
- `buscar_mensagens` com `termo` em maiúsculas e em minúsculas devolve o mesmo
  resultado; um termo que não existe devolve lista vazia
- A Tool **não** tem SQL: ela chama o Service
- A tabela do `tf.md` tem as **5 perguntas** e as duas versões de `description`
- Os dois prints do harness estão no diretório do TF

## Regras gerais

- ✅ Uma branch por TF, com o nome `RA-tf-12`
- ✅ Entrega por Pull Request **aberto no repositório do professor** (título `TF-12 · RA · Nome`)
- ❌ Não commitar no `main`, nem fazer merge do PR
