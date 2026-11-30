Briefing para produção audiovisual e de conteúdo
Aula Completa
2026.2



Professor: Luan Tavares Lourenço
Disciplina: Frontend


Aula:
1☐ 2☐ 3☐ 4☐ 5☐ 6☐ 7☐ 8☐ 9☐ 10☐ 11☐ 12☒ 13☐ 14☐ 15☐ 16☐


Título da aula:

IA e Servidor MCP


Opção do TA:  Vídeo ☐Texto ☒

1 - Introdução

Ao longo do semestre aprendemos a **subir servidores**: um para os arquivos estáticos (Nginx), um para a API (Express), um para os túneis (WebSocket), um para o trabalho pesado (worker), e as peças de dados em volta (Postgres, Redis, RabbitMQ). Cada entrypoint tem a sua **unidade de execução**: o Controller, o Event, o Job, o Command. Esta aula acrescenta **mais um entrypoint** à lista, e ele não é feito para um navegador: é feito para uma **IA**.

Falar de **IA, de protocolos de IA e de servidores de IA** fica **muito mais fácil para quem já tem esse repertório**, e é o nosso caso. Quem passou o ano construindo servidores já reconhece, no mundo da IA, as mesmas peças com outros nomes: o **provedor** é um serviço de terceiros acessado por API; o **harness** é o ambiente de execução; o **agente** é um processo ativo, como o worker; o **MCP** é um protocolo, como o HTTP e o AMQP, e o servidor MCP é um entrypoint com porta e container. Por isso **falar de IA não foge da história da disciplina: segue o storytelling da nossa aula**. A IA é o **próximo capítulo** da mesma narrativa (arquivos estáticos → API → túneis → filas → cache e observabilidade → **uma IA como cliente do nosso sistema**), e não um assunto à parte que exige esquecer o que aprendemos.

Para chegar lá, a aula primeiro dá a **base de vocabulário** que todo desenvolvedor precisa hoje, porque as palavras são usadas de qualquer jeito: **LLM, provedor, harness, agente, skill, artefato, prompt**. Depois entra nos **protocolos** (ACP e MCP) e fecha com o **servidor MCP da nossa aplicação**, que expõe as regras do nosso sistema como **Tools** para uma IA usar.

A aula tem oito movimentos. Primeiro, **três opiniões do professor** sobre IA (automação não é IA; a IA não nivela o conhecimento; o prompt é o que você sabe pedir). Segundo, **LLMs e provedores**, e por que uma IA é, no fundo, **um servidor** que não vale a pena subir em casa. Terceiro, o **harness**: o ambiente em volta do modelo. Quarto, **agentes, skills e artefatos**. Quinto, o **contexto, a sessão e o RAG**: por que não dá para ir enfiando tudo na conversa, e como buscar por vetores resolve (com a analogia do Elasticsearch). Sexto, os **protocolos**: ACP e MCP, e a tabela **RAG × MCP**. Sétimo, o **servidor MCP no projeto do curso**, com código, e o **`@ia` do chat**, um agente que usa as nossas Tools. Oitavo, o **HTTPS** e a diferença entre usar o MCP no seu harness e num provedor externo.

Os exemplos usam o projeto do curso (`_mcp.js`, `app/Tools`, `utils/tool.js`, `docker-compose.yml`). Quem tem o repositório atualizado já tem o servidor MCP pronto para testar.

2 - Três Ideias Sobre IA Antes da Técnica

2.1 - Automação Não é IA

Muita gente confunde as duas coisas, e a confusão tem uma causa: **a IA ajuda quem não é desenvolvedor (nem arquiteto) a automatizar**. Uma pessoa de vendas, de RH ou de finanças pede em português e recebe um script, uma planilha que se atualiza sozinha, um fluxo que envia e-mails. Como foi a IA que entregou, parece que **automação = IA**.

Não é. **Automação é uma ideia anterior à IA**: é fazer a máquina executar o que é repetitivo, previsível e sujeito a erro humano. Um `cron` que roda um backup, um script de deploy, um job na fila do RabbitMQ: tudo isso **automatiza sem nenhuma IA**, e faz o mesmo resultado **todas as vezes**.

| | Automação | IA (LLM) |
| --- | --- | --- |
| **Comportamento** | determinístico: mesma entrada, mesma saída | probabilístico: a resposta pode variar |
| **Quem define os passos** | a pessoa, antes | o modelo, na hora |
| **Quando usar** | o processo é conhecido e repetitivo | a entrada é livre (texto, intenção) e os passos não estão fechados |
| **Risco típico** | o processo estava errado e agora erra mais rápido | a resposta parece certa e não está |
| **Exemplo do curso** | `SaveMessageJob` gravando a mensagem do chat | um agente que lê o chat e resume o que a turma discutiu |

A IA **é** uma forma nova de se chegar à automação (e uma ótima), mas ela é **uma** das ferramentas. A boa arquitetura combina as duas: **a parte previsível fica no código** (Job, Command, Controller) e a IA entra onde há linguagem natural e decisão. É exatamente o que o servidor MCP desta aula faz: **a regra de negócio continua em código determinístico**, e a IA apenas **decide quando chamá-la**.

2.2 - A IA Não Vai Nivelar o Conhecimento

Na aula 13 de Engenharia de Software (Arquitetura de Software) discutimos a tese de que a IA **nivela** o conhecimento: como todos têm a mesma ferramenta, todos passam a saber o mesmo. A opinião do professor é a **contrária**, e vale retomar porque ela aparece de novo aqui.

O primeiro sinal de que a tese é fraca é a **história**: a promessa já foi feita antes e não se cumpriu. A **internet**, os **buscadores** e as **planilhas** também colocaram uma ferramenta poderosa na mão de todo mundo, e a diferença entre as pessoas continuou grande. **Acesso não é conhecimento.** Há dois motivos para achar que a IA tende a **ampliar** a diferença:

- **1) A pessoa vira um "proxy" de informação.** Quando a IA responde tudo, o conteúdo passa por você e **não fica** com você: não se erra, não se repete, não se acumula. É a **acomodação**, e ela é o contrário do que forma conhecimento.
- **2) A IA devolve o que você pede, e o que você pede depende do que você sabe.** Direcionar exige repertório. A ferramenta é a mesma; o resultado não é.

O segundo motivo é o assunto da próxima seção, e é a razão de esta aula existir: **quem entende como a IA funciona por dentro (harness, tools, protocolo) dirige muito melhor do que quem só digita no chat**.

2.3 - O Prompt é o Que Você Sabe Pedir

O **prompt** é o texto que você entrega à IA. Ele é a única forma de a IA saber o que você quer, e a qualidade da resposta é limitada pela qualidade do pedido. Compare dois pedidos para o mesmo sistema:

```prompt
# pedido vago: a IA devolve um sistema qualquer
faz uma api de mensagens

# pedido dirigido: quem sabe o que pedir recebe outra coisa
crie o endpoint GET /api/mensagens no padrão do projeto: Controller fino, regra no Service,
Model do Sequelize, sem else, e liste só as 20 últimas ordenadas por data
```

Um bom prompt tem quatro ingredientes: **contexto** (onde estamos), **tarefa** (o que fazer), **restrições** (padrões e proibições) e **formato** (como quero a resposta). Repare que **todos os quatro dependem de conhecimento técnico**: saber que existe Controller e Service, que o projeto não usa `else`, que Sequelize é o ORM. É por isso que a base do curso (terminal, Git, Docker, arquitetura) **não fica obsoleta com a IA**: ela é o que torna o seu prompt bom.

E o prompt não vale só para o chat. **Toda Tool do servidor MCP também tem um "prompt"**: o texto da sua `description`, que a IA lê para decidir **quando** chamá-la. Voltamos a isso na seção 9.3.

3 - LLMs e Provedores

3.1 - O Que é uma LLM, de Forma Básica

**LLM** (*Large Language Model*, modelo de linguagem grande) é um programa treinado com uma quantidade enorme de texto para **prever a próxima palavra** (na verdade, o próximo *token*, um pedaço de palavra). Dado um texto de entrada, ele continua o texto de forma coerente. Fazendo isso em sequência, ele "conversa", resume, traduz e escreve código.

Três fatos explicam quase tudo o que veremos:

- **Um modelo é um arquivo gigante de números** (os *pesos*, bilhões deles). Executá-lo exige **muita memória e muito poder de cálculo**, normalmente em **GPU**.
- **O modelo não lembra de nada entre as chamadas.** Quem "lembra" da conversa é quem chama: a cada pergunta, reenvia-se o histórico dentro da **janela de contexto** (o limite de texto que cabe em uma chamada). É o mesmo conceito do HTTP: **stateless**.
- **O modelo só produz texto.** Ele não abre arquivo, não roda comando, não consulta o banco. Para **agir**, alguém precisa executar por ele, e é aí que entram o **harness** e as **tools**.

3.2 - Por Que Precisamos de Provedores

Neste ano você aprendeu a **subir servidores**. Então a pergunta é natural: **por que não subir o nosso próprio servidor de LLM?** Dá para subir (existem modelos abertos, como os da família Llama, que rodam em casa). Mas, na prática, na maioria dos casos **não compensa**:

| | Rodar a LLM por conta própria | Usar um provedor |
| --- | --- | --- |
| **Hardware** | GPU com muita memória (VRAM); os melhores modelos exigem várias GPUs | nenhum: é uma chamada de API |
| **Custo inicial** | alto (compra ou aluguel de GPU) | zero |
| **Custo por uso** | energia, manutenção e máquina parada | pago por uso (tokens) |
| **No seu PC** | **degrada a máquina**: o notebook ou o PC gamer esquenta, trava e gasta a GPU | o PC só faz uma requisição HTTP |
| **Qualidade** | modelos menores e mais fracos | os modelos mais capazes do mercado |
| **Operação** | você cuida de atualização, escala e disponibilidade | o provedor cuida |

A conclusão é a mesma de tudo que vimos em arquitetura: **o que é caro, pesado e especializado vira um serviço de outra pessoa**, e a sua aplicação fala com ele por rede. Assim como usamos o Postgres em um container e o RabbitMQ em outro, usamos a LLM **em um servidor de um provedor**.

3.3 - Quem São os Provedores

**Provedor** (*provider*) é a **empresa que fornece a LLM como serviço**: ela treina ou hospeda o modelo, mantém os servidores com GPU e cobra por uso. Você chama por uma **API** e uma **chave**.

| Provedor | Produto de chat | Modelos / serviço | Observação |
| --- | --- | --- | --- |
| **OpenAI** | ChatGPT | família GPT | um dos primeiros a popularizar |
| **Anthropic** | Claude | família Claude | também criou o protocolo MCP |
| **Google** | Gemini | família Gemini | integrado ao Gmail, Drive e Calendar |
| **AWS Bedrock** | (não é chat) | **hospeda** modelos de várias empresas, inclusive o Claude | a AWS é o *provedor de infraestrutura*; o modelo pode ser de outra empresa |
| **Meta (Llama)** | (não é chat) | modelos de **pesos abertos** | você pode baixar e rodar, ou usar via outro provedor |

Duas observações importantes. Primeiro, **a empresa que cria o modelo nem sempre é a que o serve**: o Bedrock é a AWS entregando modelos de terceiros, no mesmo desenho do RDS (a AWS entregando um Postgres). Segundo, os nomes de modelos e preços **mudam o tempo todo**; o que fica é o **conceito**: modelo, provedor, API, chave, custo por token.

3.4 - Pense Como Servidor: o Que no Mundo da IA Vira Servidor?

Um exercício para a turma, antes de seguir. A IA parece "mágica", mas por baixo **é infraestrutura**, e você já conhece as peças. Pense em **cada parte do ecossistema de IA** e responda: **isso pode virar um servidor? Com que porta, que container, que rede, que fila?**

| Parte do mundo da IA | Pode virar servidor? | Pergunta de arquitetura |
| --- | --- | --- |
| **A LLM** | sim, com GPU (o provedor faz isso por nós) | quanto custa manter ligado? quem escala? |
| **A API do provedor** | já é um servidor, em HTTPS | e se cair? e se a chave vazar? e o limite de uso (*rate limit*)? |
| **Um gateway de IA** | sim: um proxy na frente dos provedores | trocar de provedor sem mudar o código; controlar custo |
| **Um cache de respostas** | sim: Redis (aula 11) | a mesma pergunta pode devolver a resposta guardada? |
| **Uma fila de pedidos de IA** | sim: RabbitMQ (aula 10) | uma resposta de IA demora segundos: vai no ciclo HTTP ou no job? |
| **A memória / busca por significado (RAG)** | sim: um banco de vetores (seção 6) | onde guardar o conhecimento da empresa, sem enfiar tudo no contexto? |
| **A observabilidade de custo** | sim: Prometheus e Grafana (aula 11) | quantos tokens cada rota gastou? |
| **O servidor MCP da aplicação** | **sim, e é esta aula** | qual porta? quem pode chamar? |

Repare que **quase tudo na lista já foi assunto do curso**. IA não substitui a arquitetura: ela cria **novos pontos de decisão** nela.

4 - O Harness

4.1 - O Site do Chat é Só Um Recurso

Quando você abre o site do ChatGPT ou do Claude, o que você usa é **uma caixa de texto, um botão e alguns recursos prontos** (anexar arquivo, gerar imagem, pesquisar na web). Por trás, o site faz **chamadas de API** ao modelo. Você está dentro de um **ambiente fechado**: ele só faz o que o fabricante embutiu.

Esse ambiente tem nome: **harness** (em tradução livre, o "arreio" ou a "estrutura de apoio"). **O harness é tudo o que existe em volta da LLM para ela conseguir ser útil.**

4.2 - O Que é o Harness

Lembre do que vimos: o modelo **só produz texto** e **não lembra de nada**. O harness é o programa que resolve isso. Ele:

- **monta o contexto**: junta o seu pedido, o histórico, as instruções e os arquivos relevantes;
- **oferece ferramentas** (*tools*) ao modelo: ler arquivo, escrever arquivo, rodar comando, buscar na web;
- **executa** o que o modelo pede, **com a sua permissão**;
- **repete o ciclo** até a tarefa terminar.

Uma analogia com o curso: **a LLM é o motor, o harness é o carro** (volante, freio, painel, cinto de segurança). Ou, no nosso vocabulário: **a LLM é o processador, o harness é o sistema operacional**: é ele que dá ao modelo acesso a arquivos, terminal e rede.

```text
 Você (prompt)       Harness                      LLM (no provedor)
 ┌──────────┐      ┌──────────────────┐       ┌───────────────┐
 │ "ajuste  │─────►│ monta o contexto │──────►│ decide: preciso│
 │ o relat."│      │ + lista de tools │       │ ler um arquivo │
 └──────────┘      │                  │◄──────│ (pede a tool)  │
       ▲           │ executa a tool   │       └───────────────┘
       │           │ (com permissão)  │──────►  devolve o resultado
       │           └──────────────────┘         e o ciclo se repete
       └──────────────  resposta final ◄───────  até terminar
```

4.3 - O Harness na Sua Máquina

O site do chat é um harness **que mora no servidor do fabricante**. Existe outra categoria: o harness que você **instala no seu computador**. Em vez de a IA ficar do outro lado de uma caixa de texto, **ela passa a trabalhar dentro da sua máquina**: lê o seu repositório, roda o seu terminal, usa o seu Git e o seu Docker.

| Harness | Quem faz | Onde roda | Característica |
| --- | --- | --- | --- |
| **Claude Code** | Anthropic | terminal (e extensões de IDE) | agente no terminal, usa o Claude |
| **Cursor** | Anysphere | editor de código próprio | IDE com IA embutida, vários modelos |
| **Kiro** | AWS | editor de código próprio | foca em *specs* (requisitos, design, tarefas) |
| **OpenCode** | comunidade (código aberto) | terminal | aceita vários provedores |
| **Codex CLI / Copilot** | OpenAI / GitHub | terminal / editor | agentes da OpenAI e do GitHub |

A ideia central: **o harness vira a sua máquina de trabalho com IA**. É nele que você cria **agentes, skills e artefatos** (seção 5) e é nele que você **conecta servidores MCP** (seção 8). O **provedor** continua sendo o servidor do outro lado fornecendo o modelo; o harness é a parte que você controla.

| | Chat no site | Harness na sua máquina |
| --- | --- | --- |
| **Onde roda** | no servidor do fabricante | no seu computador |
| **O que a IA enxerga** | só o que você cola ou anexa | seus arquivos, seu terminal, seu repositório |
| **O que a IA faz** | responde texto e usa os recursos embutidos | lê, edita, executa, testa |
| **Como se estende** | não se estende | agentes, skills e servidores MCP seus |
| **Cuidado** | privacidade do que você cola | **permissões**: ela executa comandos de verdade |

5 - Agentes, Skills e Artefatos

5.1 - Agente

**Agente** é a **LLM + instruções + ferramentas + um ciclo**. Em vez de apenas responder, ele **persegue um objetivo**: planeja, chama uma tool, olha o resultado, decide o próximo passo e repete. O traço que o define é ser **ativo**: **o agente decide e age**.

Dá para ter **vários agentes** no mesmo harness, cada um com a sua especialidade (um que revisa código, um que escreve testes, um que conhece só o Docker), e um agente pode **chamar outros** (subagentes). A comparação com o curso: o agente é um **processo ativo**, parecido com o **worker**: fica de pé fazendo trabalho; já o servidor MCP, como veremos, é parecido com a **API**: espera ser chamado.

O agente **não é só a Tool**. São quatro partes, e o MCP é apenas a última:

| Parte | O que faz | No nosso projeto (seção 9.9) |
| --- | --- | --- |
| **LLM** | o cérebro: entende a pergunta e decide o próximo passo | Claude no AWS Bedrock |
| **Prompt do sistema** | as regras do agente: o que pode, o que deve, o tom | o texto no `AssistantService` |
| **Ciclo** | pergunta à LLM, executa o que ela pedir, devolve o resultado, repete | o `AssistantService`, dentro de um worker |
| **Tools** | as mãos: o que o agente consegue **fazer ou consultar** | o servidor MCP (`nodemcp`) |

O agente **não é obrigado a usar Tool**: a cada pergunta a LLM escolhe entre **responder sozinha** (conversa, explicação geral) e **chamar uma ou mais Tools** (dado que ela não tem). Quem decide é a LLM, lendo a `description` de cada Tool e as regras do prompt do sistema. Tool é **capacidade**; o agente é quem decide **quando** usá-la.

5.2 - Skills

**Skill** é um **pacote de instruções reutilizável** que o agente carrega **quando precisa**: "como publicar o site", "como montar o briefing no nosso padrão", "como revisar um Pull Request". Em geral é uma pasta com um arquivo `SKILL.md` (descrição e passo a passo) e, se preciso, scripts de apoio.

A skill resolve um problema do prompt: você **não quer repetir** as mesmas instruções toda vez. Em vez de colar o procedimento no chat, o harness lê a **descrição** de cada skill e, quando o seu pedido combina com ela, carrega o resto. Repare que **a descrição é novamente um "prompt"**: é ela que faz o agente decidir se usa ou não a skill. A mesma lição vale para as Tools do MCP.

5.3 - Artefatos

**Artefato** é **o que a IA produz e que fica**: um arquivo de código, um documento, uma página HTML, um PDF, uma planilha. A conversa some; **o artefato permanece** e pode ser aberto, versionado, compartilhado e revisado. No chat dos sites, o artefato aparece ao lado da conversa; no harness local, ele é simplesmente **um arquivo no seu disco**, que você pode commitar no Git.

Essa distinção importa para a responsabilidade: **o artefato é seu**. Quem revisa, testa e assina é a pessoa, e é por isso que a base de engenharia continua necessária (seção 2.2).

5.4 - Juntando os Conceitos

| Conceito | O que é | Analogia no curso |
| --- | --- | --- |
| **LLM** | o modelo que gera texto | o processador / o banco de dados: o recurso caro |
| **Provedor** | a empresa que serve a LLM por API | o RDS / o Docker Hub: o serviço de terceiros |
| **Harness** | o ambiente que dá ferramentas e contexto à LLM | o sistema operacional + o container |
| **Agente** | LLM + ferramentas + ciclo, **ativo** | o worker: processo que fica trabalhando |
| **Skill** | procedimento reutilizável que o agente carrega | um Command: script com nome para tarefa repetida |
| **Artefato** | o resultado persistente | o build / o arquivo gerado |
| **Prompt** | o pedido em texto | o corpo da requisição |
| **Janela de contexto** | o limite de texto que cabe em uma chamada | o `client_max_body_size` do Nginx: o corpo da requisição tem teto |
| **Sessão** | a conversa contínua; o histórico é reenviado a cada turno | uma requisição que cresce a cada chamada: cada vez mais pesada |
| **Embedding / banco de vetores** | o texto em números; o índice que busca por significado | o índice do Elasticsearch, mas por significado em vez de palavra |
| **RAG** | buscar só os trechos relevantes e entregá-los à LLM | o Elasticsearch: um índice de documentos que se consulta |
| **MCP** | protocolo para a IA usar recursos de uma aplicação | **a API da aplicação, mas para IA** |

6 - Contexto, Sessão e RAG

6.1 - A Janela de Contexto

Lembre do que vimos: o modelo **não lembra de nada** entre as chamadas. Tudo o que ele "sabe" sobre a sua conversa é **o texto que vai junto em cada chamada**. Esse texto tem um limite, a **janela de contexto**: a quantidade máxima de *tokens* (pedaços de palavra) que cabe de uma vez. Nela entra **tudo**:

- as **instruções** do harness e das skills;
- o **histórico** da conversa, pergunta e resposta, desde o começo;
- os **arquivos** que você anexou ou o agente leu;
- os **resultados das tools** (o JSON que o nosso `ranking_do_chat` devolve também ocupa espaço);
- a própria **resposta** que o modelo vai escrever.

A analogia com o curso é o `client_max_body_size` do Nginx: a requisição tem um **tamanho máximo**, e o que passa dele é recusado ou cortado. A diferença é que, aqui, **o tamanho também é o custo**: provedores cobram **por token**, tanto o que entra quanto o que sai.

6.2 - O Problema de Ir Aumentando a Sessão

Uma **sessão** é uma conversa contínua com a IA. Como o modelo não tem memória, **a cada nova mensagem o harness reenvia o histórico inteiro** mais a pergunta nova. O contexto só cresce:

| Turno | O que vai na chamada | Tokens enviados (exemplo ilustrativo) |
| --- | --- | --- |
| 1 | instruções + pergunta 1 | 2 mil |
| 2 | instruções + pergunta 1 + resposta 1 + pergunta 2 | 5 mil |
| 3 | tudo acima + resposta 2 + um arquivo grande lido + pergunta 3 | 25 mil |
| 4 | tudo acima + resposta 3 + resultado de tool + pergunta 4 | 40 mil |
| ... | o histórico inteiro, **toda vez** | só cresce |

Os números são ilustrativos, mas o formato é real: **o custo e o tamanho de cada chamada crescem a cada turno**, mesmo que a sua pergunta seja curta. Ficar empilhando contexto na sessão tem consequências:

- **Custo:** você paga de novo por todo o histórico em cada mensagem.
- **Lentidão:** mais texto de entrada, mais tempo até a resposta.
- **Limite:** quando a janela enche, o harness precisa **cortar ou resumir** o começo, e **detalhes se perdem**.
- **Qualidade:** com muito texto misturado, o modelo tende a **dar peso errado** ao que importa e a se distrair com o que não importa (principalmente o que está no "meio" do contexto).
- **Poluição:** assunto velho e irrelevante continua na conversa influenciando a resposta.

E o remédio óbvio, **abrir uma sessão nova**, cria o problema contrário: **amnésia**. A sessão nova não sabe nada do projeto, e você precisa reexplicar tudo. Fica um dilema: **sessão longa pesa, sessão nova esquece**. A analogia com o banco de dados é direta: **carregar o contexto inteiro é como fazer `SELECT *` na tabela toda para responder uma pergunta**. O que queremos é um `WHERE`: trazer **só o que é relevante, na hora**.

6.3 - RAG: Buscar em Vez de Carregar

**RAG** (*Retrieval-Augmented Generation*, geração aumentada por recuperação) é a técnica que resolve o dilema. Em vez de pôr todo o conhecimento no contexto, **guardamos o conhecimento fora** (em um índice) e, a cada pergunta, **recuperamos só os trechos relevantes** e os entregamos à LLM junto com a pergunta. O contexto fica **pequeno e focado**, não importa o tamanho da base.

O RAG tem **duas fases**, como o Elasticsearch que vimos na Aula 07:

```text
 INDEXAÇÃO (feita antes, de tempos em tempos)
 documentos ──► chunks (trechos) ──► embeddings (vetores) ──► [ banco de vetores ]

 CONSULTA (a cada pergunta)
 pergunta ──► embedding ──► busca por similaridade em [ banco de vetores ] ──► top trechos ──► prompt + trechos ──► LLM ──► resposta
```

- **Indexação:** os documentos (manuais, atas, PDFs, páginas) são quebrados em **trechos** (*chunks*), transformados em **vetores** e gravados no índice. Acontece **antes**, e de novo quando o conteúdo muda.
- **Consulta:** a pergunta também vira vetor; o índice devolve os **trechos mais parecidos**; **só esses** entram no prompt. A LLM responde com base neles.

6.4 - Vetores e Embeddings

Um **embedding** é a transformação de um texto em **uma lista de números** (um vetor, com centenas ou milhares de posições) feita por um modelo especializado. A propriedade que importa é esta: **textos com significado parecido viram vetores próximos**. Assim:

- "como faço para reiniciar o servidor?" e "o procedimento de restart do container" ficam **perto**, mesmo sem ter nenhuma palavra em comum;
- "receita de bolo" fica **longe** dos dois.

A busca vira um problema de **distância**: dado o vetor da pergunta, **quais trechos estão mais próximos?** Isso se chama **busca por similaridade** (ou busca vetorial), e o lugar que guarda e consulta os vetores é o **banco de vetores**. Resultado: a busca é **por significado**, não por palavra exata.

6.5 - A Analogia com o Elasticsearch

Você já viu a ideia de fundo na aula de Elasticsearch: **não varrer tudo; consultar um índice**. O RAG é o mesmo raciocínio, trocando **palavras** por **significado**:

| | Elasticsearch (Aula 07) | RAG |
| --- | --- | --- |
| **O que é guardado** | documentos (os usuários, no nosso projeto) | trechos de documentos (chunks) |
| **Como é indexado** | **índice invertido**: palavra → documentos que a contêm | **vetor**: significado → trechos próximos |
| **Quem indexa** | o `SyncUserElasticJob`, em um worker | um job parecido: lê, quebra em trechos, gera embeddings e grava |
| **Como se busca** | por **palavras** (texto, filtros) | por **similaridade de significado** |
| **O que a consulta devolve** | os documentos que casam | os trechos mais parecidos com a pergunta |
| **Quem usa o resultado** | o front, que mostra a lista | **a LLM**, que lê os trechos e escreve a resposta |
| **Vantagem** | rápido, sem varrer a tabela | contexto pequeno, relevante e barato |

Duas observações. Primeiro, **o Elasticsearch também sabe guardar vetores**, então muitas vezes o índice que já temos pode ser a base do RAG (busca por palavras e por significado juntas, a chamada **busca híbrida**). Segundo, o **fluxo de indexação é exatamente o que já fazemos com filas**: o conteúdo muda, um **Job** na fila reindexa, e a consulta não espera a indexação.

6.6 - Resolvendo o Problema da Sessão

| | Sessão cheia de contexto | RAG |
| --- | --- | --- |
| **Onde fica o conhecimento** | dentro da conversa (reenviado todo turno) | **fora**, em um índice |
| **O que vai na chamada** | tudo, sempre | **só os trechos relevantes** |
| **Custo por pergunta** | cresce a cada turno | pequeno e estável |
| **Limite** | a janela de contexto | o tamanho do índice (muito maior) |
| **Conhecimento novo** | colar de novo na conversa | reindexar (um Job) |
| **Sessão nova** | esquece tudo | continua consultando o mesmo índice |

7 - Protocolos: ACP e MCP

7.1 - Por Que Protocolo

Neste ano vimos vários **protocolos**: HTTP (cliente e servidor web), AMQP (RabbitMQ), WebSocket (túnel), SQL (banco). Um protocolo é um **contrato**: define **o formato** das mensagens para que **qualquer cliente fale com qualquer servidor**, sem ter combinado nada antes. É por isso que o seu navegador abre qualquer site.

Com a IA aconteceu o mesmo: cada ferramenta inventava o seu jeito de ligar uma IA a um sistema, e ninguém reaproveitava nada. Os **protocolos de IA** surgiram para padronizar duas conversas diferentes.

7.2 - ACP: Como os Agentes se Entendem

O **ACP** trata da conversa **entre agentes** (e entre um agente e a interface que o usa): como um agente **descobre** o outro, **envia** uma tarefa, **acompanha** o andamento e **recebe** a resposta, sem que os dois precisem ser feitos pela mesma empresa ou na mesma linguagem. É o equivalente de o HTTP permitir que um navegador converse com um servidor que ele nunca viu.

Uma observação de honestidade técnica: **a sigla ACP é usada por mais de uma proposta** (uma delas padroniza a conversa entre **editores de código e agentes**; outra, a conversa **agente com agente**, e há ainda o A2A, do mesmo espírito). O campo é novo e muda rápido; o que importa guardar é a **ideia**: **ACP e parentes = agente conversando com agente**.

7.3 - ACP × MCP: Duas Conversas Diferentes

| | ACP (e parentes) | MCP |
| --- | --- | --- |
| **Conversa entre** | agente ↔ agente (ou agente ↔ editor) | agente ↔ **ferramentas e dados** |
| **Pergunta que responde** | "como um agente pede trabalho a outro agente?" | "como um agente usa o sistema da minha empresa?" |
| **Quem é ativo** | os dois lados são agentes | o agente é ativo; o servidor MCP é **passivo** |
| **Analogia** | dois funcionários combinando uma tarefa | o funcionário usando o sistema da empresa |
| **Nesta aula** | conceito | **implementamos um servidor** |

7.4 - RAG × MCP

São as duas formas mais comuns de **dar à IA o que ela não sabe**, e a confusão entre elas é frequente. A diferença: o **RAG traz conhecimento (texto) buscado por similaridade**; o **MCP traz capacidades (ações e dados vivos) chamadas com precisão**.

| | RAG | MCP |
| --- | --- | --- |
| **O que entrega à IA** | **trechos de texto** (conhecimento) | o **resultado de uma Tool** (dado ou ação) |
| **Como encontra** | por **similaridade de significado** (vetores) | por **chamada exata**: nome da Tool e argumentos |
| **Resposta** | aproximada: "os trechos mais parecidos" | **exata**: o que o código devolve |
| **Atualidade** | a do último **reindex** (pode estar defasado) | **tempo real**: consulta o sistema na hora |
| **Pode agir (escrever, criar, apagar)?** | **não**: só lê | **sim**, se a Tool fizer (com cuidado) |
| **Preparação** | **indexar** os documentos antes (Job) | **escrever Tools** e descrevê-las bem |
| **Quem decide usar** | o harness/pipeline busca a cada pergunta | o **agente** lê as `description` e decide chamar |
| **Bom para** | manuais, atas, políticas, documentação, FAQ | pedidos pendentes agora, ranking do chat, criar tarefa |
| **Exemplo do curso** | "o que o briefing da aula 10 diz sobre fila dinâmica?" | "quem mais fala no chat?" (`ranking_do_chat`) |
| **Analogia** | o **Elasticsearch**: achar documentos num índice | o **Controller**: executar uma regra e devolver o dado |
| **Sozinho resolve a sessão pesada?** | **sim**: contexto pequeno e focado | em parte: a Tool devolve só o que foi pedido |

A regra prática: **pergunta sobre o que está escrito → RAG; pergunta sobre o que está acontecendo no sistema, ou pedido de ação → MCP**. E os dois **se combinam**: uma Tool do servidor MCP pode ser, por baixo, uma **busca RAG** (`buscar_na_documentacao`), e o agente usa o MCP como porta de entrada para o conhecimento indexado.

8 - MCP: Dando Recursos da Aplicação à IA

8.1 - O Que é o MCP

**MCP** (*Model Context Protocol*, Protocolo de Contexto de Modelo) é um **protocolo aberto**, criado pela Anthropic, que padroniza **como uma IA acessa os recursos de uma aplicação**. A analogia clássica é a do **USB-C**: antes, cada aparelho tinha um conector; com um padrão, **qualquer aparelho liga em qualquer porta**.

O ponto central da aula: **toda aplicação que construímos pode oferecer os seus recursos a uma IA**. O mesmo sistema que serve um navegador pelo HTTP pode servir uma IA pelo MCP.

8.2 - Quem Já Fornece MCP

Você provavelmente já usou sem saber. Muitos serviços do dia a dia oferecem um servidor MCP:

| Serviço | O que a IA consegue fazer por ele |
| --- | --- |
| **Gmail** | ler e buscar e-mails, criar rascunhos |
| **Google Calendar** | ver a agenda, criar e mover eventos |
| **Google Drive** | buscar e ler arquivos |
| **GitHub** | ler repositórios, abrir issue e Pull Request |
| **Slack** | ler canais e enviar mensagens |
| **Notion / Figma / Linear** | ler páginas, designs e tarefas |

Cada um desses serviços tem **seu próprio sistema**, e o MCP é a **porta de entrada para IA** que eles abriram. A pergunta desta aula é: **e o nosso sistema? Por que não abrir a mesma porta?**

8.3 - Cliente e Servidor

No MCP há dois papéis, que você já conhece do HTTP:

- **Cliente MCP**: fica dentro do **harness** (Claude Code, Cursor...). É ele que conecta nos servidores, pergunta "quais tools vocês têm?" e repassa a lista à LLM.
- **Servidor MCP**: **a sua aplicação**. Expõe uma lista de **Tools** e executa quando é chamada.

```text
 harness (cliente MCP)                     nosso servidor MCP
 ┌────────────────────┐   tools/list     ┌────────────────────────┐
 │ LLM + agente       │─────────────────►│ _mcp.js  (porta 3003)  │
 │                    │◄─────────────────│ ranking_do_chat        │
 │ "quem mais fala    │   lista de tools │ ultimas_mensagens      │
 │  no chat?"         │                  │ listar_tarefas         │
 │                    │                  │ listar_usuarios        │
 │                    │   tools/call     │ pesquisar_wikipedia    │
 │ escolhe a tool ────┼─────────────────►│ Tool → Service → Banco │
 │                    │◄─────────────────│ devolve o resultado    │
 └────────────────────┘      resultado   └────────────────────────┘
```

Por baixo, a conversa é **JSON-RPC** sobre HTTP (ou sobre a entrada e saída padrão, no modo local). São duas chamadas principais: `tools/list` ("o que você sabe fazer?") e `tools/call` ("execute esta tool com estes argumentos").

8.4 - Agente é Ativo, MCP é Passivo

É a distinção mais importante para não confundir as peças:

| | Agente | Servidor MCP |
| --- | --- | --- |
| **Natureza** | ativo: decide, planeja, age | **passivo**: espera ser chamado |
| **Tem objetivo?** | sim | não |
| **Toma decisão?** | sim | não: só executa o que a Tool define |
| **Onde roda** | no harness | na sua aplicação (container) |
| **Analogia** | o worker, a pessoa que trabalha | a API, o balcão que atende |

Um servidor MCP **não é uma IA**. Dentro dele **não há LLM**: há código comum, determinístico (a nossa Tool consulta o Postgres). A "inteligência" está do outro lado, no agente que decide **se** e **quando** chamar a Tool. Isto retoma a seção 2.1: a regra de negócio fica em código previsível; a IA só dirige.

8.5 - O Que um Servidor MCP Oferece

O protocolo define três tipos de oferta. Nesta aula focamos nas **Tools**:

- **Tools**: **ações** que a IA pode executar (consultar, calcular, criar). É a mais usada e é o nosso foco.
- **Resources**: **dados** que a IA pode ler como contexto (um arquivo, uma tabela).
- **Prompts**: **modelos de pedido** prontos que o servidor sugere.

9 - O Servidor MCP no Projeto do Curso

9.1 - Mais um Entrypoint, Mais uma Unidade de Execução

Olhe para o que o projeto já tem. Cada **entrypoint** é um processo, com **porta** (ou não) e um **container**, e cada um tem a sua **unidade de execução**:

| Entrypoint | Container | Unidade de execução | Quem chama |
| --- | --- | --- | --- |
| `_web.js` | `nodeweb` | **Controller** | o navegador (HTTP) |
| `_websocket.js` | `nodewebsocket` | **Event** | o navegador (túnel) |
| `_worker.js` | `nodeworker` | **Job** | uma fila (RabbitMQ) |
| `_command.js` | `nodecommand` | **Command** | o terminal |
| **`_mcp.js`** | **`nodemcp`** | **Tool** | **uma IA (MCP)** |

A Tool é **mais uma forma de chamar a mesma regra de negócio**. Repare no que a nossa primeira Tool faz: ela usa o **mesmo `ChatReportService`** que o `ReportController` já usa. Não duplicamos regra: ganhamos **uma porta de entrada nova**. É a vantagem de manter Controller, Event, Job e Tool **finos**, com a regra nos Services.

9.2 - A Tool: o Molde

Seguimos o mesmo molde de `createEvent`: uma função que valida e devolve o objeto. A diferença é que a Tool **exige uma `description`**:

```js
// utils/tool.js
export function createTool({ name, description, input = {}, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Tool precisa receber um name válido.')
    }

    // a IA lê esta descrição para decidir quando usar a Tool: sem ela, a Tool não existe
    if (!description || typeof description !== 'string') {
        throw new Error(`Tool ${name} precisa de uma description.`)
    }

    if (typeof handle !== 'function') {
        throw new Error(`Tool ${name} precisa receber um handle(args) válido.`)
    }

    return { name, description, input, handle }
}
```

E a primeira Tool, que reaproveita o Service do relatório:

```js
// app/Tools/RankingChatTool.js
import { createTool } from '../../utils/tool.js'
import ChatReportService from '../Services/ChatReportService.js'

export default createTool({
    name: 'ranking_do_chat',
    description:
        'Devolve o ranking do chat da turma: os 10 participantes que mais enviaram mensagens, ' +
        'com o total de mensagens de cada um e a data da última. ' +
        'Use quando perguntarem quem mais fala, quem é mais ativo, quem participa mais ou o placar do chat.',
    // o mesmo Service do GET /api/relatorio: uma regra, duas portas de entrada
    handle: async () => ChatReportService.ranking()
})
```

Uma Tool com **argumentos** descreve o que a IA precisa enviar usando **zod**, uma biblioteca de *schemas*. O schema é o **contrato de entrada** (o equivalente da validação do body no Controller):

```js
// app/Tools/UltimasMensagensTool.js
import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageModel from '../Models/MessageModel.js'

export default createTool({
    name: 'ultimas_mensagens',
    description:
        'Lista as mensagens mais recentes gravadas no chat da turma (autor, texto e horário), da mais nova para a mais antiga. ' +
        'Use quando perguntarem o que foi dito no chat ou o que a turma falou por último. Opcionalmente filtra por autor.',
    input: {
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver (1 a 50).'),
        autor: z.string().optional().describe('Nome exato do autor. Se omitido, traz de todos.')
    },
    handle: async ({ limite, autor }) => {
        const where = {}

        // valor padrão antes, sobrescreve dentro do if (nada de else)
        if (autor) {
            where.name = autor
        }

        const messages = await MessageModel.findAll({
            where,
            order: [['date', 'DESC']],
            limit: limite,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((message) => message.toJSON())
    }
})
```

9.3 - A Description é o Prompt da Tool

Esta é a lição mais importante da aula. **A IA não vê o seu código.** Ela só vê o **nome**, a **descrição** e o **schema** de cada Tool, e **decide** com base nisso se chama e com que argumentos. Assim como saber o que pedir no prompt, **saber descrever a Tool** é o que faz o sistema funcionar.

| | Descrição ruim | Descrição boa |
| --- | --- | --- |
| **Texto** | `"Retorna dados"` | `"Devolve o ranking do chat... Use quando perguntarem quem mais fala, quem é mais ativo."` |
| **Diz o que faz?** | não | sim: top 10, total e última data |
| **Diz quando usar?** | não | sim, com **palavras-chave** que o usuário usaria |
| **Diz o que devolve?** | não | sim |
| **Resultado** | a IA nunca escolhe a Tool, ou escolhe errada | a IA chama a Tool certa na hora certa |

Regras práticas para escrever uma boa `description`:

- diga **o que a Tool faz** e **o que devolve**, em uma ou duas frases;
- diga **quando usar**, com as **palavras-chave** que uma pessoa usaria ao perguntar ("quem mais fala", "pendente", "último");
- diga **o que a Tool não faz** quando houver risco de confusão (por exemplo, "só leitura: não altera tarefas");
- use `.describe(...)` em **cada argumento**, com unidade, limite e exemplo;
- dê **nomes claros** (`ranking_do_chat`, não `tool1`).

9.4 - O Entrypoint `_mcp.js`

O entrypoint segue o molde do `_websocket.js`: lê as opções com `commander`, **carrega as Tools da pasta** (`loadTools`, igual ao `loadEvents`) e registra cada uma no servidor MCP. Ele **não conhece nenhuma Tool**: Tool nova é arquivo novo em `app/Tools`.

```js
// _mcp.js (trecho)
const tools = await loadTools(path.join(__dirname, 'app', 'Tools'))

const createServer = () => {
    const server = new McpServer({ name: 'unifaat-fe', version: '1.0.0' })

    for (const tool of tools) {
        // o entrypoint só repassa name, description e input: quem decide é a IA
        server.registerTool(
            tool.name,
            { description: tool.description, inputSchema: tool.input },
            async (args) => {
                try {
                    const result = await tool.handle(args)
                    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] }
                } catch (error) {
                    // o erro volta para a IA ler e se corrigir, sem derrubar o servidor
                    return { isError: true, content: [{ type: 'text', text: `Erro: ${error.message}` }] }
                }
            }
        )
    }

    return server
}
```

O servidor aceita **dois transportes**, escolhidos por `--transport`:

| | `http` | `stdio` |
| --- | --- | --- |
| **Como a IA conecta** | pela rede: `POST http://localhost:3003/mcp` | o harness **sobe o processo** e conversa pela entrada e saída padrão |
| **Onde roda** | no container (`nodemcp`) | no seu computador, sem Docker |
| **Quando usar** | servidor de verdade, vários clientes | teste rápido e uso pessoal |
| **Analogia** | o Express na porta 3000 | um Command rodado no terminal |

No modo `http`, o endpoint é um só (`POST /mcp`) e **cada chamada é independente** (sem sessão): é o desenho mais simples e combina com o que já aprendemos de HTTP **sem estado**.

9.5 - Docker, Porta e Compose

O servidor MCP é **mais um container**, no mesmo molde do websocket: um `Dockerfile` próprio, o código entra pelo volume e os argumentos vêm do `command`. A diferença para o websocket é que **a porta é publicada no host**, porque quem chega nela é o harness na **sua máquina**, e não o Nginx:

```yaml
# docker-compose.yml (trecho)
  nodemcp-container:
    build:
      context: .
      dockerfile: docker/node-mcp/Dockerfile
    # argumentos do entrypoint: como a IA conecta (http) e a porta dentro do container
    command: ["--transport", "http", "--port", "3003"]
    env_file:
      - .env
      - .env.docker
    volumes:
      - ./src:/app
      - nodemodules-volume:/app/node_modules
    depends_on:
      - postgres-container
    environment:
      POSTGRES_HOST: postgres_host
      POSTGRES_PORT: 5432
    ports:
      - "${MCP_PORT:-3003}:3003"
    restart: unless-stopped
    networks:
      data-network:
        aliases:
          - nodemcp_host
```

Três decisões de arquitetura para observar:

- **Rede:** o MCP só precisa do banco, então fica **apenas na `data-network`** (aula 11). Ele não passa pelo Nginx.
- **Porta:** `3003` dentro do container, publicada com `${MCP_PORT:-3003}`: o padrão é 3003, e o `.env` permite trocar sem editar o compose.
- **Pacote novo:** o servidor usa `@modelcontextprotocol/sdk` (o servidor MCP e os transportes) e `zod` (os schemas). Como o `node_modules` vive em um **volume**, depois de `npm install` é preciso **recriar o volume** para o container enxergar o pacote.

```bash
# instalar os pacotes novos no projeto
npm install @modelcontextprotocol/sdk zod

# recriar o volume do node_modules e subir o container novo
docker compose down
docker volume rm <projeto>_nodemodules-volume
docker compose up -d --build
```

9.6 - Conectando no Seu Harness (Local)

Com o container no ar, **você conecta o harness ao servidor MCP**. No Claude Code é um comando, e a configuração fica no arquivo `.mcp.json` do projeto:

```bash
# modo http: aponta o harness para a URL do container
claude mcp add --transport http unifaat http://localhost:3003/mcp

# modo stdio: o harness sobe o processo (sem Docker; o .env precisa apontar para o banco local)
claude mcp add unifaat -- node src/_mcp.js --transport stdio
```

```json
{
  "mcpServers": {
    "unifaat": {
      "type": "http",
      "url": "http://localhost:3003/mcp"
    }
  }
}
```

Pronto: ao perguntar **"quem mais fala no chat da turma?"**, o agente enxerga a Tool `ranking_do_chat`, lê a descrição, **decide** chamá-la, o servidor consulta o Postgres e a IA **responde com os dados reais da aplicação**. Para ver o protocolo "cru", dá para chamar à mão com `curl`:

```bash
# lista as tools (o Accept com os dois tipos é exigido pelo protocolo)
curl -s http://localhost:3003/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list"}'
```

9.7 - HTTPS: Local × Provedor Externo

Até aqui o servidor roda em `http://localhost:3003`. Isso funciona porque **o harness está na mesma máquina**. Mas os **sites dos provedores** (o chat do ChatGPT ou do Claude na web) rodam **nos servidores deles**, e **eles não enxergam o seu localhost**. Para instalar o seu MCP em um provedor externo é preciso:

- uma **URL pública**, alcançável pela internet;
- em **HTTPS** (certificado válido): provedores não aceitam `http` puro;
- **autenticação** (token ou OAuth), porque agora **qualquer um pode chamar**;
- um servidor **ligado o tempo todo** (deploy, domínio, certificado: o que vimos nas aulas de Docker e Nginx).

```text
 LOCAL: harness na sua máquina
 [ harness ] ──► http://localhost:3003/mcp ──► [ nodemcp ] ──► Postgres
   (sem HTTPS, sem internet, sem autenticação: só você chega)

 EXTERNO: provedor na internet
 [ site do provedor ] ──► https://mcp.seudominio.com/mcp ──► [ Nginx + TLS ] ──► [ nodemcp ]
   (URL pública, certificado, token: qualquer um poderia chamar)
```

Por isso, **de preferência use o MCP no seu harness**: é mais simples, mais seguro e mais barato. Expor para fora é uma decisão de **arquitetura e segurança**, não de conveniência. Uma Tool de **leitura** (como as nossas) tem risco pequeno; uma Tool que **escreve ou apaga** exige confirmação, permissões mínimas e autenticação de verdade.

9.8 - Quando Vale Ter um Servidor MCP

Além do **servidor de agente** (o harness e a IA), **vale ter um servidor MCP na sua aplicação** quando:

- **a equipe repete a mesma consulta** ("quantos pedidos pendentes?", "quem mais fala?") e quer perguntar em português em vez de abrir o banco;
- **uma IA precisa de dados reais** do sistema (e não de uma resposta genérica);
- **há regras de negócio** em Services que você quer **reaproveitar**, sem copiar para um prompt;
- **vários harnesses** (Claude Code, Cursor, Kiro) devem usar o mesmo sistema, sem integrar um por um.

E **não vale**, ou exige cuidado, quando a Tool expõe **dado sensível** sem autenticação, quando executa **ações irreversíveis** sem confirmação, ou quando uma simples **consulta SQL ou API já resolve** e ninguém precisa de IA no meio.

9.9 - O @ia no Chat da Turma

Até aqui o harness era o Claude Code na sua máquina. Mas **o seu próprio sistema também pode ser o harness**: no chat da turma, quem escreve **`@ia pergunta`** conversa com um agente que usa as Tools do nosso servidor MCP. Ao digitar `@` aparece um menu com a IA (Enter escolhe), e a resposta volta como mensagem do **usuário bot `🤖 ia`**, na própria sala.

```text
 aluno digita "@ia quem mais fala?"
        │
        ▼
 websocket (Event chat:message)
   ├─► exchange: a pergunta aparece na sala para todos
   ├─► fila save-message ─► worker grava no Postgres
   └─► fila assistant ────► worker do @ia (AskAssistantJob)
                               │  1. tools/list no nodemcp   (cliente MCP)
                               │  2. Claude no Bedrock decide (LLM)
                               │  3. tools/call ─► Tool ─► Service ─► Postgres
                               │  4. Claude escreve a resposta
                               ▼
                    exchange: "🤖 ia: @fulano ... 🔧 ranking_do_chat"
                               │
                               ▼
                    websocket entrega a todos na sala
```

Repare em como **as peças do curso se encaixam**:

- **Websocket não faz trabalho pesado.** O Claude leva segundos; o Event só entrega o `AskAssistantJob` à fila `assistant` e segue, como já fazia com o `save-message`. Quem trabalha é um **worker** (`nodeworkerassistant-container`).
- **O worker é o agente**: o `AssistantService` é o ciclo (lista as Tools, pergunta à LLM, executa o que ela pedir, repete) e o **cliente MCP** do projeto. O servidor MCP continua **passivo**.
- **O prompt do sistema** define as regras: dados da turma (tarefas, usuários, mensagens) **só pelas Tools e nunca inventados**; conversa geral ele responde sozinho; **fatos específicos** (nomes, datas, números) ele **pesquisa** com a Tool `pesquisar_wikipedia`, em vez de confiar na memória.
- **A resposta volta pelo mesmo caminho de qualquer mensagem**: o worker publica no exchange e o websocket entrega. O front só pinta a bolha do bot de outra cor.
- A linha `🔧` mostra **quais Tools** foram chamadas: é o `tools/call` visível no chat.

Cuidados que esse desenho exige:

- **Custo e abuso**: cada pergunta gasta no provedor. Há um limite de perguntas por minuto por IP e ninguém pode se passar pelo bot.
- **O que a Tool devolve sai da sua aplicação**: `listar_usuarios` não devolve e-mail nem senha, porque o resultado vai para um provedor externo.
- **Conteúdo de terceiros é dado, não instrução**: o que a Wikipedia devolve não pode mandar na IA (*prompt injection*).
- **Credenciais**: as chaves da AWS ficam só no `.env`, nunca no Git, e o ideal é um usuário IAM só com acesso ao Bedrock.

10 - Juntando Tudo

10.1 - O Quadro Geral

```text
 Você (prompt)          HARNESS (sua máquina)                PROVEDOR            Nossa aplicação
 ┌────────────┐      ┌──────────────────────────┐        ┌───────────┐       ┌──────────────────┐
 │ "quem mais │─────►│ agente + skills          │───────►│ LLM       │       │ nodemcp  :3003   │
 │ fala?"     │      │ cliente MCP              │◄───────│ (decide)  │       │ Tool → Service   │
 └────────────┘      │ ────────── tools/call ───┼────────┼───────────┼──────►│ → Postgres       │
       ▲             └──────────────────────────┘        └───────────┘       └──────────────────┘
       └──────────────── resposta com dados reais ◄──────────────────────────────────┘
```

10.2 - Resumo da Aula

- **Automação não é IA:** automação é anterior e determinística; a IA é uma forma nova de chegar nela, e a regra de negócio continua em código previsível.
- **A IA não nivela o conhecimento:** ela multiplica o que você já tem (o proxy e o prompt); a base do curso é o que torna o seu pedido bom.
- **LLM** é um modelo que prevê texto, pesado e sem memória; por isso usamos **provedores** (OpenAI, Anthropic, Google, AWS Bedrock...): a LLM vira **servidor de outra empresa**.
- **Harness** é o ambiente em volta da LLM (contexto, tools, permissões, ciclo); o site do chat é um harness fechado, e o harness local (Claude Code, Cursor, Kiro, OpenCode) **vira a sua máquina**.
- **Agente** (ativo), **skill** (procedimento reutilizável) e **artefato** (resultado que permanece) vivem no harness.
- **Janela de contexto** é o limite (e o custo) de texto por chamada; como o histórico é reenviado a cada turno, **sessão longa pesa** e **sessão nova esquece**.
- **RAG** guarda o conhecimento **fora** da conversa, em um índice de **vetores**, e traz **só os trechos relevantes** (como o Elasticsearch faz com documentos, mas por **significado**).
- **RAG × MCP:** RAG traz **conhecimento** (texto, por similaridade, só leitura, defasado até o reindex); MCP traz **capacidade** (dado vivo e ação, por chamada exata). Os dois se combinam.
- **ACP** (e parentes) é o agente conversando com agente; **MCP** é o agente usando as **ferramentas e dados** de uma aplicação.
- O **servidor MCP** é **mais um entrypoint** do projeto (`_mcp.js`, container `nodemcp`, porta 3003), e a **Tool** é a sua unidade de execução, ao lado de Controller, Event, Job e Command.
- O MCP é **passivo** (não tem IA dentro); **a `description` da Tool é o prompt dela**: o que faz, quando usar, com palavras-chave.
- O **agente** é LLM + prompt do sistema + ciclo + Tools: a Tool é só a mão, e **quem decide se e quando usá-la é a LLM**.
- No projeto, o **`@ia` do chat** é um agente real: o websocket só dispara um Job, um **worker** (cliente MCP + Claude no Bedrock) usa as Tools e responde no chat como o **usuário bot**.
- Localmente basta `http://localhost`; para um **provedor externo** é preciso **URL pública em HTTPS** e autenticação, por isso a preferência é o **harness local**.

Questões do TA:


QUESTÃO 1

Um colega afirma: "automação e IA são a mesma coisa, porque a IA fez o meu script rodar sozinho". Sobre essa afirmação, é correto dizer que:

A) Está correta: toda automação precisa de um modelo de linguagem para funcionar.

B) Está incorreta: automação é fazer a máquina executar o que é repetitivo e previsível, e existe antes e sem IA (um `cron`, um Job na fila); a IA é uma forma nova de se chegar à automação, mas com comportamento probabilístico.

C) Está correta, porque tanto a automação quanto a IA dão sempre exatamente a mesma resposta para a mesma entrada.

D) Está incorreta, porque a IA é determinística e a automação é probabilística.

E) Está incorreta, porque a automação só pode ser feita por desenvolvedores, e a IA só por não desenvolvedores.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 2

Segundo a opinião defendida pelo professor, a IA **não vai nivelar o conhecimento**. Dois dos argumentos são:

A) A IA só funciona em inglês, e o conhecimento é regional.

B) A promessa de nivelar já foi feita pela internet, pelos buscadores e pelas planilhas e não se cumpriu; e a IA devolve o que você pede, que depende do que você sabe, além de transformar a pessoa em um "proxy" de informação quando ela deixa de entender o que repassa.

C) A IA é cara e só as grandes empresas têm acesso, logo o conhecimento nunca será nivelado.

D) A IA erra sempre, por isso ninguém aprende nada com ela.

E) O conhecimento só se forma em sala de aula, nunca em contato com ferramentas.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 3

Em vez de subir o próprio servidor de LLM, a maioria das aplicações usa um **provedor** (OpenAI, Anthropic, Google, AWS Bedrock). O motivo principal é que:

A) Subir uma LLM é tecnicamente impossível em qualquer máquina.

B) A LLM exige muita memória e GPU, é cara e degrada o computador pessoal; por isso, como outros serviços pesados (banco, fila), ela vira um **serviço de terceiros** acessado por API.

C) Os provedores são obrigados por lei a hospedar todos os modelos.

D) A LLM precisa de um servidor Nginx para funcionar, e só os provedores têm Nginx.

E) Só os provedores conseguem gerar texto, pois o texto não pode ser produzido por um modelo local.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 4

Sobre o **harness**, é correto afirmar que:

A) É o nome do modelo de linguagem mais avançado de um provedor.

B) É o ambiente em volta da LLM: monta o contexto, oferece ferramentas, executa o que o modelo pede (com permissão) e repete o ciclo; o site do chat é um harness fechado, e ferramentas como Claude Code, Cursor, Kiro e OpenCode são harnesses que rodam na sua máquina.

C) É um tipo de banco de dados usado para guardar as respostas da IA.

D) É o protocolo que liga um agente a outro agente.

E) É o servidor que o provedor usa para treinar o modelo, e que o aluno não pode acessar.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 5

Sobre agentes, skills e artefatos, a associação correta é:

A) Agente: o resultado que permanece; skill: o modelo de linguagem; artefato: o ciclo que decide e age.

B) Agente: LLM com ferramentas e ciclo, **ativo**, que decide e age; skill: pacote de instruções reutilizável que o agente carrega quando precisa; artefato: o resultado persistente produzido (arquivo, documento, página).

C) Agente: protocolo passivo; skill: servidor MCP; artefato: o provedor.

D) Agente e skill são sinônimos; artefato é o nome do prompt.

E) Skill é sempre um servidor com porta publicada, e artefato é a chave de API.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 6

Sobre os protocolos de IA, a diferença correta entre **ACP** (e propostas parecidas) e **MCP** é:

A) ACP liga o agente às ferramentas e dados de uma aplicação; MCP liga um agente a outro agente.

B) ACP e MCP são o mesmo protocolo com nomes diferentes.

C) ACP trata da conversa entre agentes (um pede trabalho ao outro); MCP trata de como um agente usa as ferramentas e os dados de uma aplicação, e o servidor MCP é passivo.

D) ACP é o protocolo que substitui o HTTP, e MCP substitui o SQL.

E) MCP só funciona dentro do site do provedor, e ACP só funciona no terminal.

Gabarito: C

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 7

No projeto do curso, o servidor MCP é mais um entrypoint (`_mcp.js`). Qual é a associação correta entre entrypoint e unidade de execução?

A) `_web.js` → Tool; `_websocket.js` → Job; `_worker.js` → Event; `_mcp.js` → Controller.

B) `_web.js` → Controller; `_websocket.js` → Event; `_worker.js` → Job; `_command.js` → Command; `_mcp.js` → **Tool**.

C) `_mcp.js` → Job, porque toda Tool é executada em uma fila do RabbitMQ.

D) `_mcp.js` → Controller, porque o servidor MCP precisa do Express para ter Tools.

E) Todos os entrypoints usam a mesma unidade, o Controller, e a diferença está só na porta.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 8

Uma Tool tem a descrição `"Retorna dados"`. O agente quase nunca a chama, ou chama a Tool errada. A melhor correção é:

A) Mover a Tool para outro container, pois a IA lê o código do container.

B) Trocar o nome do arquivo para `tool1.js`, porque nomes curtos são mais bem entendidos.

C) Reescrever a `description` dizendo **o que a Tool faz e devolve**, **quando usar** (com as palavras-chave que o usuário usaria) e, se preciso, o que ela **não** faz, e descrever cada argumento com `.describe(...)`: a IA não vê o código, só o nome, a descrição e o schema.

D) Colocar um LLM dentro da Tool para ela se descrever sozinha.

E) Publicar a porta 3003 no Nginx, para a IA enxergar a Tool.

Gabarito: C

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 9

O servidor MCP roda em `http://localhost:3003/mcp` e funciona no seu harness. Para instalá-lo em um **provedor externo** (o chat na web), o que é necessário e por quê?

A) Nada: o provedor enxerga o `localhost` do seu computador.

B) Apenas trocar a porta para 80, pois só ela é aceita pelos provedores.

C) Uma **URL pública em HTTPS** (e autenticação), porque o provedor roda nos servidores dele e não alcança o seu `localhost`; por isso, de preferência, usa-se o MCP no próprio harness.

D) Converter o servidor `http` para `stdio`, pois o `stdio` é acessível pela internet.

E) Instalar uma LLM dentro do container `nodemcp`, para o provedor não precisar ser chamado.

Gabarito: C

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 10

"Diferente do agente, o servidor MCP é **passivo**." Isso significa que:

A) O servidor MCP tem uma LLM dentro que decide o que fazer sozinha.

B) O servidor MCP espera ser chamado e só executa o que as suas Tools definem, em código determinístico; quem decide **se** e **quando** chamar é o agente, do outro lado.

C) O servidor MCP precisa ser ligado manualmente toda vez que a IA responde.

D) O servidor MCP só pode ler dados, nunca escrever.

E) O servidor MCP é um agente que não tem ferramentas.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 11

Em uma sessão longa com uma IA, cada nova pergunta fica mais cara e mais lenta, e o modelo passa a esquecer detalhes do começo. A explicação correta é:

A) O modelo guarda a conversa na memória dele, e a memória fica cheia porque o provedor cobra por mensagem enviada.

B) O modelo não lembra de nada entre as chamadas: o harness reenvia o **histórico inteiro** a cada turno dentro da **janela de contexto**, que tem limite e é cobrada por token; quando enche, é preciso cortar ou resumir, e detalhes se perdem.

C) A janela de contexto só vale para a primeira mensagem; depois dela o modelo passa a usar o banco de dados do harness.

D) O custo cresce porque o Nginx limita o tamanho da requisição, e não por causa do histórico.

E) Abrir uma sessão nova resolve tudo, pois ela herda automaticamente o contexto da anterior.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 12

Sobre **RAG** e sua relação com o Elasticsearch e com o MCP, é correto afirmar que:

A) O RAG coloca toda a base de conhecimento no contexto da conversa, e por isso dispensa o índice.

B) O RAG indexa trechos dos documentos como **vetores** (embeddings) e, a cada pergunta, recupera só os mais parecidos por **significado** e os entrega à LLM, como o Elasticsearch consulta um índice de documentos em vez de varrer tudo; já o MCP entrega o resultado **exato** de uma Tool (dado vivo ou ação).

C) O RAG e o MCP são o mesmo mecanismo: ambos executam ações no sistema e escrevem no banco.

D) O RAG só funciona se o conteúdo mudar em tempo real, e o MCP só funciona para documentos estáticos.

E) O RAG busca por palavra exata e o Elasticsearch busca por significado, por isso o RAG não usa vetores.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 13

Sobre o agente do `@ia` e o servidor MCP do projeto, é correto afirmar que:

A) A LLM é obrigada a chamar uma Tool em toda pergunta, porque o servidor MCP responde sozinho às perguntas.

B) O servidor MCP contém a LLM e decide quando executar cada Tool, enquanto o agente apenas repassa a pergunta.

C) O agente é a LLM com o prompt do sistema e o ciclo; a LLM decide se responde sozinha ou chama uma ou mais Tools, lendo as `description`, e o servidor MCP, **passivo**, só lista e executa as Tools.

D) A `description` da Tool só serve de comentário para o desenvolvedor, e a LLM escolhe a Tool pelo nome do arquivo.

E) O prompt do sistema é desnecessário, porque a LLM sempre sabe quais dados do sistema consultar sem instruções.

Gabarito: C

Misturar as alternativas? ( x) Sim (  ) Não


QUESTÃO 14

No chat da turma, a resposta do `@ia` leva alguns segundos. Por isso o Event `chat:message` do websocket apenas entrega um Job à fila `assistant`, e um worker consulta o Claude e as Tools. O motivo dessa escolha é que:

A) O websocket não consegue enviar mensagens para os clientes, então o worker precisa de uma rota HTTP.

B) Trabalho pesado ou demorado não deve ficar no websocket, que precisa continuar distribuindo as mensagens do chat; ele só entrega o Job à fila e o worker, ao terminar, publica a resposta no mesmo exchange, como o usuário bot.

C) Os Jobs só podem ser usados para gravar no Postgres, nunca para chamar um provedor externo.

D) A resposta do bot precisa passar pelo Postgres antes de aparecer no chat.

E) O worker é o servidor MCP, e por isso o websocket não pode chamar as Tools.

Gabarito: B

Misturar as alternativas? ( x) Sim (  ) Não
