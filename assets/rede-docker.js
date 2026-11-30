/* Diagrama interativo da rede Docker (aulas/rede-docker).
   Os itens são elementos HTML posicionados no palco; as setas são desenhadas
   num SVG por cima, a partir da posição real de cada elemento (recalculadas
   quando o tamanho muda). Sem else: early return / continue. */
(function(){
  var W = 2100;
  /* celular (≤ 700 px): palco vertical fixo de 660 px; fios com pontos próprios (o desktop não usa) */
  var mobileMq = window.matchMedia('(max-width: 700px)');
  var MOBILE_W = 660;
  var MOBILE_POINTS = {
    'b-grafana': [[3, 78], [3, 705]],
    'b-prom': [[7, 78], [7, 1130]],
    'b-15672': [[99, 134], [345, 134], [345, 870]],
    'tools-6375': [[644, 78], [644, 992]],
    'tools-6789': [[340, 78], [340, 118], [11, 118], [11, 870]],
    'peer-8080': [[355, 1555], [15, 1555], [15, 290]],
    'phone-8080': [[119, 1570], [19, 1570], [19, 300]],
    'peer-5172': [[400, 1560], [650, 1560], [650, 298]],
    'nginx-ws': [[322, 430], [322, 625]],
    'harness-3003': [[265, 125], [655, 125], [655, 1000]],
    'assistant-bedrock': [[649, 755], [649, 1626]],
    'assistant-mcp': [[640, 755], [640, 1310]],
    'assistant-rabbit': [[360, 870]]
  };
  function pointsOf(edge){
    if(!mobileMq.matches){ return edge.points || []; }
    return MOBILE_POINTS[edge.id.replace(/-t$/, '')] || [];
  }
  var stage = document.getElementById('stage');
  var svg = document.getElementById('wires');
  var NS = 'http://www.w3.org/2000/svg';

  var items = {};
  Array.prototype.forEach.call(stage.querySelectorAll('.item'), function(el){
    items[el.dataset.id] = el;
  });

  /* badges "origem:destino" das pastas montadas, dentro dos containers */
  var badges = {};
  Array.prototype.forEach.call(stage.querySelectorAll('[data-mb]'), function(el){
    badges[el.dataset.mb] = el;
  });

  /* ── conexões ─────────────────────────────────────────────
     kind: port (host → porta publicada → container), net (rede interna),
           vol (montagem de volume/pasta)
     flow (só nas montagens): in = o container lê da pasta/volume,
           out = o container escreve nela, both = lê e escreve
     points: pontos intermediários no sistema 2100 × 1300 (setas com cotovelo) */
  var EDGES = [
    { id: 'b-8080', from: 'browser', to: 'p8080', kind: 'port', points: [[78, 495]] },
    /* clientes de outros dispositivos (rede local): sobem pela esquerda até as portas do host */
    { id: 'phone-8080', from: 'phone', to: 'p8080', kind: 'port', points: [[155, 1135], [36, 1135], [36, 490], [110, 490]] },
    { id: 'peer-8080', from: 'peer', to: 'p8080', kind: 'port', points: [[445, 1115], [56, 1115], [56, 505], [118, 505]] },
    { id: 'peer-5172', from: 'peer', to: 'p5172', kind: 'port', points: [[445, 1115], [56, 1115], [56, 660], [124, 660]] },
    /* variantes túnel (espessas): os mesmos caminhos, usados só nos cenários de WebSocket */
    { id: 'b-8080-t', from: 'browser', to: 'p8080', kind: 'port', tunnel: true, scenarioOnly: true, points: [[78, 495]] },
    { id: 'phone-8080-t', from: 'phone', to: 'p8080', kind: 'port', tunnel: true, scenarioOnly: true, points: [[155, 1135], [36, 1135], [36, 490], [110, 490]] },
    { id: 'peer-8080-t', from: 'peer', to: 'p8080', kind: 'port', tunnel: true, scenarioOnly: true, points: [[445, 1115], [56, 1115], [56, 505], [118, 505]] },
    { id: '8080-nginx-t', from: 'p8080', to: 'nginx', kind: 'port', tunnel: true, scenarioOnly: true },
    { id: '8080-nginx', from: 'p8080', to: 'nginx', kind: 'port' },
    { id: 'b-5172', from: 'browser', to: 'p5172', kind: 'port', points: [[78, 655]] },
    { id: '5172-hmr', from: 'p5172', to: 'vitehmr', kind: 'port' },
    { id: 'b-15672', from: 'browser', to: 'p15672', kind: 'port', points: [[78, 120], [1030, 120]] },
    { id: '15672-rabbit', from: 'p15672', to: 'rabbitmq', kind: 'port' },
    { id: 'b-grafana', from: 'browser', to: 'p3002', kind: 'port', points: [[78, 885]] },
    { id: '3002-grafana', from: 'p3002', to: 'grafana', kind: 'port', points: [[160, 1044], [845, 1044], [845, 935]] },
    { id: 'b-prom', from: 'browser', to: 'p9090', kind: 'port', points: [[78, 956]] },
    { id: '9090-prom', from: 'p9090', to: 'prometheus', kind: 'port', points: [[66, 1038], [1325, 1038], [1325, 875]] },
    { id: '5672-rabbit', from: 'p5672', to: 'rabbitmq', kind: 'port' },
    { id: 'tools-6375', from: 'tools', to: 'p6375', kind: 'port' },
    { id: '6375-redis', from: 'p6375', to: 'redis', kind: 'port' },
    { id: 'tools-6789', from: 'tools', to: 'p6789', kind: 'port' },
    { id: '6789-pg', from: 'p6789', to: 'postgres', kind: 'port' },

    { id: 'nginx-web', from: 'nginx', to: 'nodeweb', kind: 'net' },
    { id: 'nginx-ws', from: 'nginx', to: 'nodewebsocket', kind: 'net', tunnel: true, points: [[700, 540], [700, 660]] },
    { id: 'ws-rabbit', persist: true, from: 'nodewebsocket', to: 'rabbitmq', kind: 'net', points: [[1075, 660], [1075, 405], [1045, 405]] },
    { id: 'web-rabbit', from: 'nodeweb', to: 'rabbitmq', kind: 'net', points: [[1030, 490], [1030, 420]] },
    { id: 'web-pg', from: 'nodeweb', to: 'postgres', kind: 'net' },
    { id: 'web-es', pool: true, from: 'nodeweb', to: 'elasticsearch', kind: 'net' },
    { id: 'prom-web', from: 'prometheus', to: 'nodeweb', kind: 'net' },
    { id: 'grafana-prom', from: 'grafana', to: 'prometheus', kind: 'net' },
    { id: 'grafana-pg', from: 'grafana', to: 'postgres', kind: 'net', points: [[1110, 850], [1110, 400]] },
    { id: 'web-redis', from: 'nodeweb', to: 'redis', kind: 'net', points: [[1150, 408], [1900, 408]] },
    { id: 'cmd-redis', from: 'nodecommand', to: 'redis', kind: 'net', points: [[1665, 418], [1930, 418]] },
    { id: 'worker-redis', from: 'nodeworker', to: 'redis', kind: 'net' },
    { id: 'cmd-rabbit', from: 'nodecommand', to: 'rabbitmq', kind: 'net' },
    { id: 'cmd-pg', from: 'nodecommand', to: 'postgres', kind: 'net' },
    { id: 'cmd-es', pool: true, from: 'nodecommand', to: 'elasticsearch', kind: 'net' },
    { id: 'worker-rabbit', persist: true, from: 'nodeworker', to: 'rabbitmq', kind: 'net' },
    { id: 'worker-pg', from: 'nodeworker', to: 'postgres', kind: 'net' },
    { id: 'worker-es', pool: true, from: 'nodeworker', to: 'elasticsearch', kind: 'net' },
    /* worker da fila save-message (SaveMessageJob): consome a fila e grava a mensagem no Postgres */
    { id: 'save-rabbit', persist: true, from: 'nodeworkersave', to: 'rabbitmq', kind: 'net' },
    { id: 'save-pg', from: 'nodeworkersave', to: 'postgres', kind: 'net' },
    /* servidor MCP e o worker do @ia */
    { id: 'harness-3003', from: 'harness', to: 'p3003', kind: 'port' },
    { id: '3003-mcp', from: 'p3003', to: 'nodemcp', kind: 'port' },
    { id: 'mcp-pg', from: 'nodemcp', to: 'postgres', kind: 'net', points: [[1500, 885], [1500, 396]] },
    { id: 'assistant-mcp', from: 'nodeassistant', to: 'nodemcp', kind: 'net' },
    { id: 'assistant-rabbit', persist: true, from: 'nodeassistant', to: 'rabbitmq', kind: 'net', points: [[1972, 600], [1040, 600], [1040, 396]] },
    /* o sentido da ENTREGA do job (só nos cenários): o RabbitMQ entrega a fila assistant ao worker, que a consome pela conexão persistente acima */
    { id: 'rabbit-assistant', scenarioOnly: true, from: 'rabbitmq', to: 'nodeassistant', kind: 'net', points: [[1052, 396], [1052, 614], [1955, 614]] },
    { id: 'assistant-bedrock', from: 'nodeassistant', to: 'bedrock', kind: 'net', points: [[2090, 720], [2090, 1216]] },


    { id: 'm-nginx-public', from: 'nginx', to: 'v-public', kind: 'vol', flow: 'in', src: 'mb-nginx-public' },
    { id: 'm-nginx-aulas', from: 'nginx', to: 'b-aulas', kind: 'vol', flow: 'in' , anchor: 'mb-nginx-aulas' },
    { id: 'm-nginx-logs', from: 'nginx', to: 'b-logs', kind: 'vol', flow: 'out' , anchor: 'mb-nginx-logs' },
    { id: 'm-compiler-public', from: 'vitecompiler', to: 'v-public', kind: 'vol', flow: 'out', src: 'mb-compiler-public' },
    { id: 'm-compiler-resources', from: 'vitecompiler', to: 'b-resources', kind: 'vol', flow: 'in' , anchor: 'mb-compiler-resources' },
    { id: 'm-compiler-nm', from: 'vitecompiler', to: 'v-nodemodules', kind: 'vol', flow: 'in', src: 'mb-compiler-nm' },
    { id: 'm-hmr-resources', from: 'vitehmr', to: 'b-resources', kind: 'vol', flow: 'in' , anchor: 'mb-hmr-resources' },
    { id: 'm-hmr-nm', from: 'vitehmr', to: 'v-nodemodules', kind: 'vol', flow: 'in', src: 'mb-hmr-nm' },
    { id: 'm-web-src', from: 'nodeweb', to: 'b-src', kind: 'vol', flow: 'in' , anchor: 'mb-web-src' },
    { id: 'm-web-public', from: 'nodeweb', to: 'v-public', kind: 'vol', flow: 'in', src: 'mb-web-public' },
    { id: 'm-web-nm', from: 'nodeweb', to: 'v-nodemodules', kind: 'vol', flow: 'in', src: 'mb-web-nm' },
    { id: 'm-cmd-src', from: 'nodecommand', to: 'b-src', kind: 'vol', flow: 'in' , anchor: 'mb-cmd-src' },
    { id: 'm-cmd-nm', from: 'nodecommand', to: 'v-nodemodules', kind: 'vol', flow: 'in', src: 'mb-cmd-nm' },
    { id: 'm-worker-src', from: 'workers', to: 'b-src', kind: 'vol', flow: 'in' , anchor: 'mb-worker-src' },
    { id: 'm-worker-nm', from: 'workers', to: 'v-nodemodules', kind: 'vol', flow: 'in', src: 'mb-worker-nm' },
    { id: 'm-ws-src', from: 'nodewebsocket', to: 'b-src', kind: 'vol', flow: 'in' , anchor: 'mb-ws-src' },
    { id: 'm-ws-nm', from: 'nodewebsocket', to: 'v-nodemodules', kind: 'vol', flow: 'in', src: 'mb-ws-nm' },
    { id: 'm-pg-vol', from: 'postgres', to: 'v-postgres', kind: 'vol', flow: 'both', src: 'mb-pg-vol' },
    { id: 'm-pg-init', from: 'postgres', to: 'b-init', kind: 'vol', flow: 'in' , anchor: 'mb-pg-init' },
    { id: 'm-rabbit-vol', from: 'rabbitmq', to: 'v-rabbitmq', kind: 'vol', flow: 'both', src: 'mb-rabbit-vol' },
    { id: 'm-grafana-vol', from: 'grafana', to: 'v-grafana', kind: 'vol', flow: 'both', src: 'mb-grafana-vol' },
    { id: 'm-grafana-prov', from: 'grafana', to: 'b-grafana-prov', kind: 'vol', flow: 'in', anchor: 'mb-grafana-prov' },
    { id: 'm-prom-vol', from: 'prometheus', to: 'v-prometheus', kind: 'vol', flow: 'both', src: 'mb-prom-vol' },
    { id: 'm-prom-conf', from: 'prometheus', to: 'b-prom-conf', kind: 'vol', flow: 'in', anchor: 'mb-prom-conf' },
    { id: 'm-es-vol', from: 'elasticsearch', to: 'v-elastic', kind: 'vol', flow: 'both', src: 'mb-es-vol' }
  ];

  /* ── detalhes de cada item (painel) ─────────────────────── */
  var INFO = {
    phone: { t: 'Celular (outro dispositivo, mesma rede Wi-Fi)', p: 'Fora do seu PC e fora das redes edge e data. Abre http://IP-DO-SEU-PC:8080/chat (o IP da rede, ex.: 192.168.1.171) e cai na porta 8080 → nginx, igual ao navegador. O túnel WebSocket sobe pelo mesmo caminho. O nginx repassa o IP real em X-Real-IP (é o que aparece na lista de online).' },
    peer: { t: 'PC de colega (mesma rede local)', p: 'Outro computador da sala. Também usa o IP do seu PC: 8080 para o site e o chat, 5172 se você deixar o Vite HMR aberto. Qualquer porta publicada fica alcançável na rede (5672, 15672, 6789 também, se o firewall deixar), mas só a 8080 é a do dia a dia.' },
    browser: { t: 'Navegador (no host)', p: 'Está fora da rede Docker. Só alcança o que tem porta publicada: 8080 (nginx), 5172 (Vite HMR) e 15672 (painel do RabbitMQ).' },
    tools: { t: 'Ferramentas no host', p: 'psql, DBeaver ou um Node rodando fora do Docker. Entram pelas portas publicadas 6789 (Postgres) e 6375 (Redis).' },
    nginx: { t: 'nginx-container', d: [['imagem', 'build docker/nginx (nginx:stable-alpine)'], ['porta', '8080 no host → 80'], ['redes', 'edge-network'], ['hostname', 'sem alias (ninguém chama o nginx por dentro)'], ['montagens', 'public-volume → /var/www · ./aulas → /var/www/aulas · ./src/logs/nginx → /var/log/nginx']], p: 'Porta de entrada. try_files procura o arquivo estático em /var/www (public-volume); se não achar, @node faz proxy_pass para nodeweb_host:3000. Para o chat, location /socket.io/ repassa o Upgrade e DISTRIBUI as conexões entre as réplicas do nodewebsocket (upstream): o nginx também entra na escalabilidade.' },
    nodeweb: { t: 'nodeweb-container', d: [['imagem', 'build docker/node-web (node:25)'], ['entry point', 'nodemon _web.js (Express na 3000)'], ['redes', 'edge-network + data-network (ponte)'], ['hostname', 'nodeweb_host'], ['montagens', './src → /app · public-volume → /app/public · nodemodules-volume → /app/node_modules']], p: 'API, views EJS e busca. Fala com postgres_host:5432, rabbitmq_host:5672 (dispatch de jobs), elasticsearch_host:9200 (busca) e redis_host:6379 (cache do relatório). Expõe /metrics (prom-client) para o Prometheus coletar: o nginx devolve 404 a esse caminho de fora. Não tem porta no host: só o nginx chega nele.' },
    nodecommand: { t: 'nodecommand-container (efêmero)', d: [['imagem', 'build docker/node-command (node:25)'], ['entry point', 'node _command.js (migrate, seed, create-example-job...)'], ['redes', 'data-network'], ['hostname', 'nodecommand_host'], ['montagens', './src → /app · nodemodules-volume → /app/node_modules'], ['ciclo de vida', 'sobe, executa um comando e some (run --rm)']], p: 'Não fica rodando: docker compose run --rm nodecommand-container migrate cria o container, executa o comando e o remove. Tem acesso a Postgres, RabbitMQ, Elastic e Redis (migrations, seeds, carga inicial do índice, limpar o cache).' },
    nodewebsocket: { t: 'nodewebsocket-container', d: [['imagem', 'build docker/node-websocket (node:25)'], ['entry point', 'nodemon _websocket.js --exchange notifications --port 3001'], ['redes', 'edge-network + data-network (ponte)'], ['hostname', 'nodewebsocket_host (porta 3001 só dentro da rede)'], ['montagens', './src → /app · nodemodules-volume → /app/node_modules']], p: 'Mantém os túneis WebSocket (Socket.IO) abertos com os navegadores e é consumer do exchange fanout do RabbitMQ: cada Event do cliente vira publish no exchange, e a cópia que volta na fila exclusiva deste servidor vira io.emit para os clients dele. Só conecta e distribui eventos: o trabalho pesado (como processar uma imagem) vai para o nodeworker pelo mesmo RabbitMQ. Cada instância cria a sua fila dinâmica nos exchanges notifications e results. Sem porta no host: o nginx repassa o Upgrade (location /socket.io/). Escala com --scale nodewebsocket-container=N.' },
    nodemcp: { t: 'nodemcp-container', d: [['imagem', 'build docker/node-mcp (node:25)'], ['entry point', 'nodemon _mcp.js --transport http --port 3003'], ['porta', '3003 → 3003 (host → container)'], ['redes', 'data-network'], ['hostname', 'nodemcp_host:3003'], ['montagens', './src → /app · nodemodules-volume → /app/node_modules']], p: 'O servidor MCP: mais um entrypoint do projeto (como _web.js, _websocket.js e _worker.js). A unidade de execução é a Tool (app/Tools). Responde tools/list ("o que sabe fazer?") e tools/call ("execute esta Tool"); cada Tool chama um Service ou Model e consulta o Postgres. É PASSIVO: não tem IA dentro, só espera ser chamado, pelo harness (porta 3003 do host) ou pelo worker do @ia (nodemcp_host:3003, pela data-network). Fora do nginx de propósito: um provedor externo exigiria URL pública em HTTPS e autenticação.' },
    nodeassistant: { t: 'nodeworkerassistant-container', d: [['imagem', 'build docker/node-worker (node:25), a MESMA do nodeworker'], ['entry point', 'nodemon _worker.js --queue assistant'], ['redes', 'data-network'], ['hostname', 'nodeworkerassistant_host'], ['variáveis', 'MCP_URL · AWS_ACCESS_KEY_ID · AWS_SECRET_ACCESS_KEY · AWS_REGION · BEDROCK_MODEL_ID (do .env)'], ['montagens', './src → /app · nodemodules-volume → /app/node_modules']], p: 'O agente do @ia. Consome a fila assistant do RabbitMQ (AskAssistantJob) e faz o papel de cliente MCP: lista as Tools no nodemcp, pergunta ao Claude no AWS Bedrock (internet, HTTPS) o que fazer, executa a Tool que ele pedir e repete até ele responder. Publica a resposta no exchange notifications, como o usuário bot, e o nodewebsocket entrega ao chat. Trabalho de segundos: por isso é de um worker, não do websocket.' },
    workers: { t: 'workers (mesma imagem, uma fila por container)', d: [['imagem', 'build docker/node-worker (node:25), a mesma para os três'], ['entry point', 'nodemon _worker.js --queue <fila>'], ['containers', 'nodeworker-container (fila default) · nodeworkersavemessage-container (save-message) · nodeworkerassistant-container (assistant)'], ['redes', 'data-network'], ['montagens', './src → /app · nodemodules-volume → /app/node_modules (as mesmas nos três)']], p: 'O padrão da Aula 10 em ação: o websocket e o controller só entregam jobs ao RabbitMQ; quem trabalha são workers. A imagem é uma só; o que muda é o argumento --queue, e cada container consome a sua fila e executa os jobs de app/Jobs. Escalar uma fila é subir mais containers dela; isolar uma fila lenta (como a do @ia, que espera o Claude) evita que ela trave as outras.' },
    nodeworkersave: { t: 'nodeworkersavemessage-container', d: [['imagem', 'build docker/node-worker (node:25)'], ['entry point', 'nodemon _worker.js --queue save-message'], ['redes', 'data-network'], ['hostname', 'nodeworkersavemessage_host'], ['montagens', './src → /app · nodemodules-volume → /app/node_modules']], p: 'Consome a fila save-message: o Event chat:message do websocket entrega o SaveMessageJob e este worker grava cada mensagem do chat (ip, name, message, date) na tabela messages do Postgres, fora do túnel.' },
    nodeworker: { t: 'nodeworker-container', d: [['imagem', 'build docker/node-worker (node:25)'], ['entry point', 'nodemon _worker.js (fila default)'], ['redes', 'data-network'], ['hostname', 'nodeworker_host'], ['montagens', './src → /app · nodemodules-volume → /app/node_modules']], p: 'Consome a fila do RabbitMQ e executa os jobs de app/Jobs, como o SyncUserElasticJob: lê o usuário no Postgres e grava no Elasticsearch. Também fala com o Redis (por exemplo, invalidar o cache). Também recebe o trabalho pesado que o websocket não deve fazer (ex.: processar a imagem enviada no chat, fila images) e publica o resultado em outro exchange. Faz parte do boundary workers: a MESMA imagem roda em mais dois containers, um por fila (save-message e assistant).' },
    vitehmr: { t: 'nodevitehmr-container', d: [['imagem', 'build docker/node-vite-hmr (node:25)'], ['porta', '5172 no host → 5172'], ['montagens', './src/resources → /app/resources · nodemodules-volume → /app/node_modules']], p: 'Servidor de desenvolvimento do Vite com HMR: o navegador abre localhost:5172 e vê as mudanças do TypeScript na hora.' },
    vitecompiler: { t: 'nodevitecompiler-container', d: [['imagem', 'build docker/node24-vite-compiler (node:24)'], ['entry point', 'vite build --watch'], ['montagens', './src/resources → /app/resources · public-volume → /app/public · nodemodules-volume → /app/node_modules']], p: 'Não é servidor: compila resources/ (do seu PC) para public/ (public-volume), que o nginx serve e o nodeweb lê (manifest do helper vite()).' },
    grafana: { t: 'grafana-container', d: [['imagem', 'grafana/grafana:12.1.0'], ['redes', 'edge-network + data-network (ponte)'], ['porta', '3002 → 3000 (GRAFANA_PORT)'], ['hostname', 'grafana_host'], ['montagens', 'grafana-volume → /var/lib/grafana · ./docker/grafana/provisioning → /etc/grafana/provisioning']], p: 'Só MOSTRA: não guarda métrica nenhuma. Sobe com duas fontes de dados prontas (provisioning): o Prometheus (req/s, p95, hit ratio do cache) e o Postgres (a tabela messages: o log das mensagens do chat e as mensagens por minuto). Login: admin / GRAFANA_PASSWORD (padrão admin). Fica nas duas redes: na borda para você abrir no navegador, nos dados para alcançar o Prometheus e o Postgres.' },
    prometheus: { t: 'prometheus-container', d: [['imagem', 'prom/prometheus:v3.5.0'], ['redes', 'data-network'], ['porta', '9090 → 9090 (PROMETHEUS_PORT)'], ['hostname', 'prometheus_host'], ['montagens', 'prometheus-volume → /prometheus · ./docker/prometheus/prometheus.yml → /etc/prometheus/prometheus.yml']], p: 'COLETA e GUARDA as métricas: a cada 5 s faz GET /metrics no nodeweb (nodeweb_host:3000, pull, pela data-network, sem passar pelo nginx) e grava cada valor com a hora. Guarda séries temporais; o Grafana consulta com PromQL. A interface em localhost:9090 (Status > Targets) mostra se o nodeweb está UP.' },
    redis: { t: 'redis-container', d: [['imagem', 'redis:7.4-alpine'], ['porta', '6375 → 6379 (host → container)'], ['redes', 'data-network'], ['hostname', 'redis_host:6379 (dentro da rede)'], ['montagens', 'nenhuma: é cache, se perde e se refaz']], p: 'O cache em memória. O nodeweb guarda ali o ranking do chat (cache-aside) com TTL de 30 s, e a flag cache:ativo que liga e desliga o cache. Porta 6375 publicada no host para inspecionar com redis-cli; sem volume, então o cache some quando o container é recriado.' },
    postgres: { t: 'postgres-container', d: [['imagem', 'postgres:18'], ['porta', '6789 no host → 5432'], ['redes', 'data-network'], ['hostname', 'postgres_host'], ['montagens', 'postgres-volume → /var/lib/postgresql · ./src/docker/postgres/init → /docker-entrypoint-initdb.d']], p: 'Fonte da verdade. Os dados vivem no postgres-volume e sobrevivem a docker compose down.' },
    rabbitmq: { t: 'rabbitmq-container', d: [['imagem', 'rabbitmq:3.13.1-management-alpine'], ['portas', '5672 → 5672 (AMQP) · 15672 → 15672 (painel)'], ['redes', 'data-network'], ['hostname', 'rabbitmq_host'], ['montagens', 'rabbitmq-volume → /var/lib/rabbitmq']], p: 'A fila. O nodeweb publica (dispatch), o worker consome. O painel em localhost:15672 mostra filas, mensagens e consumers.' },
    elasticsearch: { t: 'elasticsearch-container', d: [['imagem', 'elasticsearch:9.5.5'], ['porta', 'nenhuma no host'], ['redes', 'data-network'], ['hostname', 'elasticsearch_host (porta 9200 só dentro da rede)'], ['montagens', 'elastic-volume → /usr/share/elasticsearch/data']], p: 'Banco de busca. Sem bloco ports: o navegador nunca fala com ele. Só nodeweb, nodecommand e nodeworker, pela data-network.' },
    p8080: { t: 'Porta 8080 → 80', p: 'ports: "8080:80". O que chega na 8080 do seu PC vai para a 80 do nginx: o site inteiro é http://localhost:8080.' },
    p5172: { t: 'Porta 5172 → 5172', p: 'ports: "5172:5172" do vite-hmr. Servidor de desenvolvimento com HMR.' },
    p3002: { t: 'Porta 3002 → 3000', p: 'ports: "${GRAFANA_PORT:-3002}:3000". Do host (e de quem estiver na sua rede), o Grafana abre em http://localhost:3002 (admin / admin por padrão).' },
    p9090: { t: 'Porta 9090 → 9090', p: 'ports: "${PROMETHEUS_PORT:-9090}:9090". A interface do Prometheus em http://localhost:9090: Status > Targets mostra o nodeweb, e a aba Graph aceita PromQL.' },
    'v-grafana': { t: 'grafana-volume (volume interno)', p: 'O banco do próprio Grafana (usuários, preferências), em /var/lib/grafana. Os dashboards NÃO dependem dele: vêm do provisioning.' },
    'v-prometheus': { t: 'prometheus-volume (volume interno)', p: 'As séries temporais coletadas, em /prometheus: sobrevivem a docker compose down.' },
    'b-grafana-prov': { t: './docker/grafana/provisioning (pasta do seu PC)', p: 'As fontes de dados (Prometheus e Postgres) e o dashboard Cache e Observabilidade em JSON: o Grafana sobe já configurado, sem clicar em nada.' },
    'b-prom-conf': { t: './docker/prometheus/prometheus.yml (arquivo do seu PC)', p: 'Diz ao Prometheus quem coletar: o job nodeweb em nodeweb_host:3000, a cada 5 s.' },
    p5672: { t: 'Porta 5672 → 5672', p: 'AMQP do RabbitMQ publicado no host, para quem roda Node fora do Docker. Dentro da rede, o acesso é rabbitmq_host:5672.' },
    p15672: { t: 'Porta 15672 → 15672', p: 'Painel web do RabbitMQ: http://localhost:15672, com o usuário e a senha do .env.' },
    p3003: { t: 'Porta 3003 → 3003', p: 'ports: "${MCP_PORT:-3003}:3003". O harness (Claude Code, Cursor...) conecta em http://localhost:3003/mcp. Não passa pelo nginx e não tem autenticação: só serve ao seu PC. Para um provedor externo seria preciso URL pública em HTTPS e token.' },
    harness: { t: 'Harness (no host)', p: 'Claude Code, Cursor, Kiro...: o ambiente da IA na sua máquina. Contém o cliente MCP: conecta no servidor MCP pela porta 3003, faz tools/list e tools/call, e a LLM (no provedor) decide quais Tools usar. Cliente ativo; o servidor MCP é passivo.' },
    bedrock: { t: 'AWS Bedrock (provedor da LLM)', p: 'O provedor: roda o Claude na infraestrutura da AWS, na internet. O worker do @ia chama a API Converse (HTTPS) com as credenciais do .env e a lista de Tools. Não subimos modelo nenhum: a LLM é o servidor de outra empresa.' },
    p6375: { t: 'Porta 6375 → 6379', p: 'ports: "6375:6379". Do host, o Redis está em localhost:6375 (redis-cli, RedisInsight); dentro da rede, em redis_host:6379. Sem senha: cuidado com a rede da sala.' },
    p6789: { t: 'Porta 6789 → 5432', p: 'ports: "6789:5432". Do host, o banco está em localhost:6789; dentro da rede, em postgres_host:5432.' },
    'v-public': { t: 'public-volume (volume interno)', p: 'O vite-compiler escreve o build em /app/public; o nginx lê em /var/www; o nodeweb lê em /app/public (manifest.json do helper vite()). O mesmo volume, em três containers, com caminhos diferentes.' },
    'v-nodemodules': { t: 'nodemodules-volume (volume interno)', p: 'O node_modules dos containers Node (web, websocket, workers, command, mcp e Vite). Criado uma vez: dependência nova exige docker volume rm fe-2026_nodemodules-volume antes do up --build.' },
    'v-postgres': { t: 'postgres-volume (volume interno)', p: 'Os dados do Postgres, em /var/lib/postgresql.' },
    'v-rabbitmq': { t: 'rabbitmq-volume (volume interno)', p: 'Filas e usuário do RabbitMQ (o usuário é criado só na primeira subida).' },
    'v-elastic': { t: 'elastic-volume (volume interno)', p: 'Os índices do Elasticsearch, em /usr/share/elasticsearch/data.' },
    'b-src': { t: './src (pasta do seu PC)', p: 'Montada em /app no nodeweb, nodecommand e nodeworker: salvou no editor, o container já vê (nodemon reinicia).' },
    'b-resources': { t: './src/resources (pasta do seu PC)', p: 'Fonte do frontend (HTML, TS, CSS, views). Montada em /app/resources no vite-hmr e no vite-compiler.' },
    'b-aulas': { t: './aulas (pasta do seu PC)', p: 'Montada em /var/www/aulas no nginx: slides, briefings e raio-x servidos em localhost:8080/aulas.' },
    'b-logs': { t: './src/logs/nginx (pasta do seu PC)', p: 'Os logs do nginx (/var/log/nginx) aparecem direto no seu PC.' },
    'b-init': { t: './src/docker/postgres/init (pasta do seu PC)', p: 'Scripts que o Postgres roda na primeira subida (/docker-entrypoint-initdb.d).' }
  };

  /* ── cenários ─────────────────────────────────────────── */
  var SCENARIOS = {
    pagina: { t: 'HTTP estático (Vite pré-compiler)', steps: [
      { e: ['m-compiler-resources', 'm-compiler-public', 'b-8080', 'phone-8080', 'peer-8080', '8080-nginx', 'm-nginx-public'] }
    ]},
    list: { t: 'HTTP API · list e get one (GET /users e GET /users/:id)', steps: [
      { e: ['b-8080', 'phone-8080', 'peer-8080', '8080-nginx', 'nginx-web', 'web-pg'], x: 'Uma API HTTP comum: GET /users (list) ou GET /users/:id (get one) entra pela 8080 do host (→ 80 do nginx). Não existe arquivo com esse caminho no public-volume, então o nginx faz proxy_pass para nodeweb_host:3000. No nodeweb, rota → controller → UserModel (findAndCountAll na lista, findByPk no get one), que consulta o Postgres em postgres_host:5432.' },
      { e: ['nginx-web', '8080-nginx', 'b-8080', 'phone-8080', 'peer-8080'], x: 'O controller monta o JSON (a lista paginada { page, limit, total, next, data } ou o usuário encontrado) e responde. A resposta volta pelo mesmo caminho: nodeweb → nginx → navegador. Sem fila, sem Elastic: só nginx, Node e Postgres.' }
    ]},
    hmr: { t: 'Vite HMR (desenvolvimento)', steps: [
      { e: ['b-5172', 'peer-5172', '5172-hmr', 'm-hmr-resources', 'm-hmr-nm'], x: 'Modo desenvolvimento: o navegador abre localhost:5172, que vai direto para o vite-hmr (nodevitehmr-container:5172), sem passar pelo nginx. O Vite lê o código do seu PC em /app/resources (bind ./src/resources) e as dependências no nodemodules-volume, e compila em memória: nada é escrito no public-volume.' },
      { e: ['m-hmr-resources', '5172-hmr', 'b-5172', 'peer-5172'], x: 'Você salva um .ts em ./src/resources: o vite-hmr enxerga a mudança na hora (bind mount), recompila só aquele módulo e avisa o navegador por WebSocket (na mesma porta 5172). O navegador troca o módulo sem recarregar a página: Hot Module Replacement.' }
    ]},
    migration: { t: 'Migration (nodecommand)', steps: [
      { e: ['m-cmd-src', 'm-cmd-nm', 'cmd-pg', 'm-pg-vol'], x: 'No terminal do host: docker compose run --rm nodecommand-container migrate. O Docker cria um container efêmero do node-command, que lê as migrations do seu PC (./src → /app/database/migrations) e as dependências (nodemodules-volume), conecta no Postgres pela rede interna (postgres_host:5432), executa as migrations pendentes e registra na tabela migrations. O Postgres grava as tabelas no postgres-volume.' },
      { e: [], items: ['nodecommand', 'postgres'], x: 'O comando termina e o --rm apaga o container: o nodecommand só existiu durante a execução. O que fica é o resultado no Postgres, persistido no postgres-volume.' }
    ]},
    fila: { t: 'HTTP API · actions (POST / PUT / DELETE /users)', steps: [
      { e: ['b-8080', 'phone-8080', 'peer-8080', '8080-nginx', 'nginx-web', 'web-pg', 'web-rabbit', 'worker-rabbit', 'worker-pg', 'worker-es'], x: 'Igual ao list e get one até o Postgres: a action (POST, PUT ou DELETE /users) entra pela 8080, o nginx passa para nodeweb_host:3000 e o controller grava no Postgres (postgres_host:5432). A diferença: o controller publica um job no RabbitMQ (rabbitmq_host:5672), o RabbitMQ entrega ao nodeworker (fila default), e o worker lê o usuário atual no Postgres e grava no Elasticsearch (elasticsearch_host:9200): PUT se existe, DELETE se não existe mais.' },
      { e: ['nginx-web', '8080-nginx', 'b-8080', 'phone-8080', 'peer-8080'], x: 'O controller responde (201, 200 ou 204) logo depois de publicar o job: a resposta volta nodeweb → nginx → navegador sem esperar o worker nem o Elastic. Por isso a busca pode levar alguns milissegundos para enxergar a mudança.' }
    ]},
    websocket: { t: 'WebSocket · chat (túnel)', steps: [
      { e: ['b-8080-t', 'phone-8080-t', 'peer-8080-t', '8080-nginx-t', 'nginx-ws'], x: 'O React abre o túnel: um GET com Upgrade: websocket entra pela 8080 e o nginx o repassa (location /socket.io/) para nodewebsocket_host:3001. O servidor responde 101 Switching Protocols e a MESMA conexão passa a trocar frames nos dois sentidos: é o túnel, aberto pelo cliente, que fica aberto enquanto a aba estiver aberta.' },
      { e: ['nginx-ws', 'ws-rabbit'], x: 'O aluno envia chat:message pelo túnel. O Event não entrega nada na tela: o nodewebsocket publica a mensagem no exchange fanout notifications do RabbitMQ (rabbitmq_host:5672).' },
      { e: ['ws-rabbit', 'nginx-ws', '8080-nginx-t', 'b-8080-t', 'phone-8080-t', 'peer-8080-t'], x: 'O exchange copia a mensagem para a fila dinâmica de CADA instância do nodewebsocket (cada uma cria a sua ao subir). Cada instância consome a sua fila e faz io.emit: a mensagem volta pelo túnel (nodewebsocket → nginx → navegador) a todos os alunos conectados nela, inclusive o autor.' },
      { e: ['ws-rabbit', 'save-rabbit', 'save-pg'], x: 'Depois de notificar, o Event também faz o dispatch do SaveMessageJob na fila save-message do RabbitMQ (rabbitmq_host:5672) e segue: o websocket não grava nada. Um worker (container nodeworkersavemessage, mesma imagem do nodeworker) consome essa fila e grava ip, name, message e date na tabela messages do Postgres (postgres_host:5432), fora do túnel.' }
    ]},
    websocketpesado: { t: 'WebSocket · evento pesado (upload de imagem → worker)', steps: [
      { e: ['b-8080-t', 'phone-8080-t', 'peer-8080-t', '8080-nginx-t', 'nginx-ws'], x: 'O aluno envia uma imagem no chat: o arquivo vai por HTTP para o storage e o React emite chat:image pelo túnel só com a referência. O nodewebsocket NÃO processa nada pesado: o Node tem um fio só, e uma conta pesada ali congelaria todos os túneis daquele servidor. Ele só conecta e distribui eventos.' },
      { e: ['ws-rabbit', 'worker-rabbit'], x: 'O Event faz o dispatch de um job na fila images do RabbitMQ (rabbitmq_host:5672) e responde chat:image:queued na hora. O nodeworker, outro container no MESMO RabbitMQ, consome a fila images: valida, redimensiona e gera a miniatura. O pesado roda ali, fora do websocket.' },
      { e: ['worker-rabbit', 'ws-rabbit', 'nginx-ws', '8080-nginx-t', 'b-8080-t', 'phone-8080-t', 'peer-8080-t'], x: 'Terminou: o worker publica o resultado em OUTRO exchange, o results. Cada instância do nodewebsocket tem a sua fila dinâmica ligada a esse exchange: o fanout copia o resultado para todas, e cada uma faz io.emit aos seus clients pelo túnel. Todos os alunos veem a imagem, e o chat nunca parou.' }
    ]},
    mcp: { t: 'Servidor MCP · harness local (Claude Code)', steps: [
      { e: ['harness-3003', '3003-mcp'], x: 'O harness (Claude Code, Cursor...) está no seu PC e conecta no servidor MCP pela porta publicada 3003 (http://localhost:3003/mcp). Ao conectar, faz tools/list ("o que você sabe fazer?") e recebe as Tools do nodemcp com a description e o schema de cada uma. Sem nginx e sem HTTPS: só o seu PC chega.' },
      { e: ['harness-3003', '3003-mcp', 'mcp-pg'], x: 'Você pergunta "quem mais fala no chat?". A LLM (no provedor) escolhe a Tool ranking_do_chat pela description; o harness envia tools/call. O nodemcp executa a Tool, que chama o Service e consulta o Postgres (postgres_host:5432), e devolve o resultado ao harness. O servidor MCP é passivo: quem decide é o agente.' }
    ]},
    ia: { t: '@ia no chat (worker + MCP + Bedrock)', steps: [
      { e: ['b-8080-t', 'phone-8080-t', 'peer-8080-t', '8080-nginx-t', 'nginx-ws'], x: 'O aluno digita "@ia pergunta" no chat. A mensagem sobe pelo túnel WebSocket como qualquer outra (8080 → nginx → nodewebsocket).' },
      { e: ['ws-rabbit'], x: 'O Event chat:message publica a mensagem no exchange (a pergunta aparece na sala para todos), faz o dispatch do SaveMessageJob e, como começa com @ia, também do AskAssistantJob na fila assistant do RabbitMQ (rabbitmq_host:5672). O websocket não espera o Claude: leva segundos.' },
      { e: ['assistant-rabbit', 'rabbit-assistant'], x: 'O RabbitMQ entrega o job da fila assistant ao worker nodeworkerassistant (mesma imagem do nodeworker, outra fila): é a seta que desce até ele. O worker já está conectado e consome a fila pela conexão persistente (o RabbitMQ empurra, ninguém fica perguntando); a conexão é a linha tracejada roxa, que o worker abre. Não há ligação direta do websocket ao worker: quem liga os dois é a fila.' },
      { e: ['assistant-mcp'], x: 'O worker é o CLIENTE MCP do projeto: conecta no nodemcp (nodemcp_host:3003, pela data-network) e faz tools/list para descobrir as Tools.' },
      { e: ['assistant-bedrock'], x: 'Entrega ao Claude, no AWS Bedrock (internet, HTTPS), a pergunta e a lista de Tools. O Claude decide: responder sozinho ou pedir uma Tool (ex.: ranking_do_chat, listar_usuarios, pesquisar_wikipedia).' },
      { e: ['assistant-mcp', 'mcp-pg'], x: 'O Claude pediu uma Tool: o worker envia tools/call ao nodemcp, que executa a Tool, consulta o Postgres (postgres_host:5432) e devolve o resultado. O worker repassa ao Claude, que escreve a resposta.' },
      { e: ['assistant-rabbit', 'ws-rabbit', 'nginx-ws', '8080-nginx-t', 'b-8080-t', 'phone-8080-t', 'peer-8080-t'], x: 'O worker publica a resposta no mesmo exchange notifications, como o usuário bot "🤖 ia". O exchange copia para cada nodewebsocket, que faz io.emit pelo túnel: todos veem a resposta no chat, com as Tools usadas.' }
    ]},
    cache: { t: 'HTTP API · relatório com cache (GET /api/relatorio)', steps: [
      { e: ['b-8080', 'phone-8080', 'peer-8080', '8080-nginx', 'nginx-web', 'web-redis'], x: 'O botão "Disparar 50 requisições" do chat faz GET /api/relatorio: entra pela 8080, o nginx passa para nodeweb_host:3000 e o controller pergunta primeiro ao Redis (redis_host:6379), o cache-aside. Se a resposta já está lá (HIT), volta direto da memória com X-Cache: HIT e o Postgres nem é tocado.' },
      { e: ['web-redis', 'web-pg'], x: 'MISS (ou cache desligado): o controller consulta o Postgres (GROUP BY na tabela messages, o ranking de quem mais falou no chat), grava o resultado no Redis com TTL de 30 s e responde com X-Cache: MISS. A próxima requisição dentro da janela de 30 s já é HIT.' },
      { e: ['nginx-web', '8080-nginx', 'b-8080', 'phone-8080', 'peer-8080'], x: 'A resposta volta nodeweb → nginx → navegador. Com a sala inteira clicando, o cache faz o Postgres trabalhar só uma vez por janela de TTL em vez de uma vez por requisição.' }
    ]},
    observabilidade: { t: 'Observabilidade (Prometheus + Grafana)', steps: [
      { e: ['prom-web'], x: 'O nodeweb só EXPÕE um texto em /metrics (prom-client: duração das requisições e acertos/erros do cache). O Prometheus vai BUSCAR (pull) esse texto no nodeweb a cada 5 s, direto pela data-network (nodeweb_host:3000), e guarda cada valor com a hora. O nginx não está no caminho: de fora, /metrics devolve 404.' },
      { e: ['b-grafana', '3002-grafana', 'grafana-prom', 'grafana-pg'], x: 'Você abre o Grafana em localhost:3002 (porta publicada 3002 → 3000). Ele NÃO guarda nada: consulta o Prometheus com PromQL (req/s, latência p95, hit ratio do cache) e o Postgres (a tabela messages: o log das mensagens do chat e as mensagens por minuto). O Grafana está nas duas redes: na borda para você abrir, nos dados para alcançar os dois.' },
      { e: ['b-prom', '9090-prom'], x: 'A interface do Prometheus em localhost:9090 (porta 9090 → 9090): Status > Targets mostra o nodeweb UP, e a aba Graph executa PromQL na mão.' }
    ]},
    busca: { t: 'HTTP API · search (POST /users/search)', steps: [
      { e: ['b-8080', 'phone-8080', 'peer-8080', '8080-nginx', 'nginx-web', 'web-pg', 'web-es'], x: 'Igual ao list e get one: POST /users/search entra pela 8080, o nginx passa para nodeweb_host:3000 e o nodeweb fala com o Postgres. A diferença: o nodeweb se conecta direto no Elasticsearch (elasticsearch_host:9200, só pela rede interna). Etapa 1: os filtros (LIKE %x% virando wildcard) rodam no Elastic, que devolve só os ids. Etapa 2: WHERE id IN (...) no Postgres pela chave primária.' },
      { e: ['nginx-web', '8080-nginx', 'b-8080', 'phone-8080', 'peer-8080'], x: 'O JSON com os usuários (na ordem do Elastic, dados atuais do Postgres, sem senha) volta nodeweb → nginx → navegador. Sem fila e sem worker: a busca só lê.' }
    ]}


  };

  /* volumes que acendem junto com o container nos cenários:
     bancos/fila → onde guardam os dados; containers Node → node_modules */
  var DATA_VOLUMES = {
    rabbitmq: ['m-rabbit-vol'],
    elasticsearch: ['m-es-vol'],
    postgres: ['m-pg-vol'],
    nodeweb: ['m-web-nm'],
    nodeworker: ['m-worker-nm'],
    nodeworkersave: ['m-worker-nm'],
    nodeassistant: ['m-worker-nm'],
    nodecommand: ['m-cmd-nm'],
    vitehmr: ['m-hmr-nm'],
    vitecompiler: ['m-compiler-nm'],
    nodewebsocket: ['m-ws-nm'],
    grafana: ['m-grafana-vol'],
    prometheus: ['m-prom-vol']
  };

  /* ── geometria ────────────────────────────────────────── */
  function box(id){
    var el = items[id] || badges[id];
    var s = stage.getBoundingClientRect();
    var r = el.getBoundingClientRect();
    return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height, cx: r.left - s.left + r.width / 2, cy: r.top - s.top + r.height / 2 };
  }

  /* ponto da borda do retângulo b na direção do ponto (tx, ty) */
  function edgePoint(b, tx, ty, gap){
    var dx = tx - b.cx;
    var dy = ty - b.cy;
    if(dx === 0 && dy === 0){ return [b.cx, b.cy]; }
    var sx = dx === 0 ? Infinity : (b.w / 2 + gap) / Math.abs(dx);
    var sy = dy === 0 ? Infinity : (b.h / 2 + gap) / Math.abs(dy);
    var s = Math.min(sx, sy);
    return [b.cx + dx * s, b.cy + dy * s];
  }

  function el(name, attrs){
    var n = document.createElementNS(NS, name);
    Object.keys(attrs).forEach(function(k){ n.setAttribute(k, attrs[k]); });
    return n;
  }

  var paths = {};
  var tubes = {};
  var labels = {};

  function draw(){
    var k = stage.clientWidth / (mobileMq.matches ? MOBILE_W : W);
    svg.innerHTML = '';
    tubes = {};
    svg.setAttribute('viewBox', '0 0 ' + stage.clientWidth + ' ' + stage.clientHeight);

    var defs = el('defs', {});
    var marker = el('marker', { id: 'arrow', viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: '7', markerHeight: '7', orient: 'auto-start-reverse' });
    marker.appendChild(el('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'context-stroke' }));
    defs.appendChild(marker);
    /* fios mais grossos (pool e túnel) têm ponta menor, senão a seta cresce junto com a espessura */
    [['arrow-pool', 3.6], ['arrow-persist', 2.8], ['arrow-tunnel', 2.4]].forEach(function(m){
      var mk = el('marker', { id: m[0], viewBox: '0 0 10 10', refX: '9', refY: '5', markerWidth: String(m[1]), markerHeight: String(m[1]), orient: 'auto-start-reverse' });
      mk.appendChild(el('path', { d: 'M0,0 L10,5 L0,10 z', fill: 'context-stroke' }));
      defs.appendChild(mk);
    });
    svg.appendChild(defs);

    EDGES.forEach(function(edge){
      /* a seta sai sempre de quem usa (o container, o navegador) e aponta para o que é usado.
         Pasta do host montada (anchor): sai da pasta na borda e entra no container até o
         badge "origem:destino" */
      /* volume interno (src): a seta sai do badge "volume:destino" do container */
      var a = box(edge.anchor ? edge.to : (edge.src || edge.from));
      var b = box(edge.anchor ? edge.anchor : edge.to);
      var mids = pointsOf(edge).map(function(p){ return [p[0] * k, p[1] * k]; });
      var first = mids.length ? mids[0] : [b.cx, b.cy];
      var last = mids.length ? mids[mids.length - 1] : [a.cx, a.cy];
      var gapEnd = 4;
      var start = edgePoint(a, first[0], first[1], 2);
      var end = edgePoint(b, last[0], last[1], gapEnd);
      var pts = [start].concat(mids, [end]);
      var d = 'M' + pts.map(function(p){ return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join(' L');

      var attrs = { d: d, class: 'wire ' + edge.kind + (edge.flow ? ' ' + edge.flow : '') + (edge.scenarioOnly ? ' only-scenario' : '') + (edge.anchor ? ' m-bind' : '') + (edge.src ? ' m-volume' : '') + (edge.pool ? ' pool' : '') + (edge.persist ? ' persist' : '') + (edge.tunnel ? ' tunnel' : ''), 'data-id': edge.id };
      if(!edge.tunnel){ attrs['marker-end'] = edge.pool ? 'url(#arrow-pool)' : (edge.persist ? 'url(#arrow-persist)' : 'url(#arrow)'); }
      var path = el('path', attrs);
      svg.appendChild(path);
      paths[edge.id] = path;
      if(edge.tunnel){
        /* miolo do tubo: por cima da parede, deixa só a borda roxa visível */
        var inner = el('path', { d: d, class: 'tube-in ' + edge.kind + (edge.scenarioOnly ? ' only-scenario' : '') });
        svg.appendChild(inner);
        tubes[edge.id] = inner;
      }

      if(!edge.label){ return; }
      /* rótulo perto do destino (rede); nas montagens, no meio da linha e do
         lado para onde ela vai, para rótulos vizinhos não se sobreporem */
      var t = edge.kind === 'vol' ? 0.5 : 0.72;
      var total = path.getTotalLength();
      var p = path.getPointAtLength(total * t);
      var anchor = 'start';
      var dx = 6;
      var mountLeft = end[0] < start[0];
      if(edge.kind === 'vol' && mountLeft){
        anchor = 'end';
        dx = -6;
      }
      var text = el('text', { x: (p.x + dx).toFixed(1), y: (p.y - 6).toFixed(1), 'text-anchor': anchor, class: 'wire-label ' + edge.kind + (edge.scenarioOnly ? ' only-scenario' : '') });
      text.textContent = edge.label;
      if(edge.kind === 'vol'){ text.setAttribute('opacity', '0'); }
      svg.appendChild(text);
      labels[edge.id] = text;
    });

    applyState();
  }

  /* ── estado: foco em item e cenário ───────────────────── */
  var focusId = null;
  var hoverId = null;
  var scenario = null;

  function neighbors(id){
    var set = {};
    set[id] = true;
    EDGES.forEach(function(e){
      if(e.from === id || e.to === id){ set[e.from] = true; set[e.to] = true; }
    });
    return set;
  }

  /* Ligações em destaque de um item: tudo que toca nele (volumes, pastas,
     containers pela rede, portas) e mais um elo de cada cadeia:
     - porta publicada: quem chega nela pelo host (navegador → 8080 → nginx);
     - volume que ele escreve: quem lê esse volume (compiler → public → nginx);
     - volume que ele lê: quem escreve nele (public ← compiler, visto do nginx). */
  var WRITES = { out: true, both: true };
  var READS = { in: true, both: true };

  function relatedEdges(id){
    var ids = [];
    EDGES.forEach(function(e){
      if(e.scenarioOnly){ return; }
      if(e.from !== id && e.to !== id){ return; }
      ids.push(e.id);

      if(e.kind === 'port'){
        var port = e.from === id ? e.to : e.from;
        EDGES.forEach(function(x){
          if(x.kind !== 'port' || x.to !== port || x.id === e.id){ return; }
          ids.push(x.id);
        });
        return;
      }

      if(e.kind !== 'vol' || e.from !== id){ return; }
      var mount = e.to;
      EDGES.forEach(function(x){
        if(x.kind !== 'vol' || x.to !== mount || x.id === e.id){ return; }
        var feeds = WRITES[e.flow] && READS[x.flow];
        var fed = READS[e.flow] && WRITES[x.flow];
        if(!feeds && !fed){ return; }
        ids.push(x.id);
      });
    });
    return ids;
  }

  function clearClasses(){
    Object.keys(paths).forEach(function(id){ paths[id].classList.remove('hot', 'flow'); });
    Object.keys(labels).forEach(function(id){
      labels[id].classList.remove('lit');
      if(labels[id].classList.contains('vol')){ labels[id].setAttribute('opacity', '0'); }
    });
    Object.keys(items).forEach(function(id){ items[id].classList.remove('lit'); });
    Object.keys(badges).forEach(function(id){ badges[id].classList.remove('lit'); });
    stage.classList.remove('focus');
  }

  function lightEdge(id, cls){
    var e = EDGES.filter(function(x){ return x.id === id; })[0];
    paths[id].classList.add(cls);
    items[e.from].classList.add('lit');
    items[e.to].classList.add('lit');
    if(e.anchor){ badges[e.anchor].classList.add('lit'); }
    if(e.src){ badges[e.src].classList.add('lit'); }
    if(!labels[id]){ return; }
    labels[id].classList.add('lit');
    labels[id].setAttribute('opacity', '1');
  }

  function syncTubes(){
    Object.keys(tubes).forEach(function(id){
      ['hot', 'flow'].forEach(function(c){ tubes[id].classList.toggle(c, paths[id].classList.contains(c)); });
    });
  }

  function applyState(){
    applyStateRaw();
    syncTubes();
  }

  function applyStateRaw(){
    clearClasses();
    if(scenario){ return applyScenario(); }
    var target = hoverId || focusId;
    if(!target){ return; }

    stage.classList.add('focus');
    items[target].classList.add('lit');
    relatedEdges(target).forEach(function(id){ lightEdge(id, 'hot'); });
  }

  /* setas e itens de um cenário: todos os passos de uma vez */
  function scenarioEdges(sc){
    var ids = [];
    sc.steps.forEach(function(st){
      st.e.forEach(function(id){
        if(ids.indexOf(id) === -1){ ids.push(id); }
      });
    });
    return ids;
  }

  function applyScenario(){
    var sc = SCENARIOS[scenario];
    stage.classList.add('focus');
    scenarioEdges(sc).forEach(function(id){ lightEdge(id, 'flow'); });
    sc.steps.forEach(function(st){
      (st.items || []).forEach(function(id){ items[id].classList.add('lit'); });
    });

    /* container aceso no cenário: os volumes dele acendem junto */
    Object.keys(DATA_VOLUMES).forEach(function(container){
      if(!items[container].classList.contains('lit')){ return; }
      DATA_VOLUMES[container].forEach(function(edgeId){
        if(paths[edgeId].classList.contains('flow')){ return; }
        lightEdge(edgeId, 'hot');
      });
    });
  }

  /* ── bolinha andando nas setas do passo atual ─────────── */
  var dots = [];
  function syncDots(){
    dots.forEach(function(d){ d.node.remove(); });
    dots = [];
    if(!scenario){ return; }
    var ids = scenarioEdges(SCENARIOS[scenario]);
    ids.forEach(function(id, i){
      var edge = EDGES.filter(function(x){ return x.id === id; })[0];
      if(edge.tunnel){
        /* tubo com duas pistas: ida (roxa, de um lado) e volta (verde-água, do outro) */
        for(var n = 0; n < 4; n++){
          [['tunnel-up', 1, 4], ['tunnel-down', -1, -4]].forEach(function(lane){
            var c = el('circle', { r: 3.6, class: 'pulse ' + lane[0] + ' ' + edge.kind });
            svg.appendChild(c);
            dots.push({ node: c, path: paths[id], offset: n / 4 + i * 0.07, dir: lane[1], lane: lane[2] });
          });
        }
        return;
      }
      /* a bolinha leva as classes da seta (net, port, m-bind...) para sumir junto com o filtro */
      var c2 = el('circle', { r: 6, class: 'pulse ' + paths[id].getAttribute('class').replace('wire ', '') });
      svg.appendChild(c2);
      dots.push({ node: c2, path: paths[id], offset: i / ids.length, dir: 1, lane: 0 });
    });
  }

  function tick(time){
    var t = (time % 1600) / 1600;
    dots.forEach(function(d){
      var len = d.path.getTotalLength();
      var f = (t + d.offset) % 1;
      if(d.dir < 0){ f = 1 - f; }
      var at = len * f;
      var p = d.path.getPointAtLength(at);
      var x = p.x;
      var y = p.y;
      if(d.lane !== 0){
        var a = d.path.getPointAtLength(Math.max(at - 1, 0));
        var b = d.path.getPointAtLength(Math.min(at + 1, len));
        var dx = b.x - a.x;
        var dy = b.y - a.y;
        var norm = Math.sqrt(dx * dx + dy * dy) || 1;
        x = p.x - dy / norm * d.lane;
        y = p.y + dx / norm * d.lane;
      }
      d.node.setAttribute('cx', x);
      d.node.setAttribute('cy', y);
    });
    requestAnimationFrame(tick);
  }
  if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){ requestAnimationFrame(tick); }

  /* ── eventos ──────────────────────────────────────────── */
  function selectItem(id){
    scenario = null;
    setScenarioButtons();
    focusId = focusId === id ? null : id;
    applyState();
    syncDots();
  }

  Object.keys(items).forEach(function(id){
    /* passar o mouse: destaque temporário (não mexe no painel nem no item clicado) */
    items[id].addEventListener('mouseenter', function(){
      if(scenario){ return; }
      hoverId = id;
      applyState();
    });
    items[id].addEventListener('mouseleave', function(){
      if(hoverId !== id){ return; }
      hoverId = null;
      applyState();
    });
    items[id].addEventListener('click', function(ev){ ev.stopPropagation(); selectItem(id); });
    items[id].addEventListener('keydown', function(ev){
      if(ev.key !== 'Enter' && ev.key !== ' '){ return; }
      ev.preventDefault();
      selectItem(id);
    });
  });

  stage.addEventListener('click', function(){
    if(!focusId){ return; }
    selectItem(focusId);
  });

  function setScenarioButtons(){
    Array.prototype.forEach.call(document.querySelectorAll('[data-scenario]'), function(b){
      b.setAttribute('aria-pressed', String(b.dataset.scenario === scenario));
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-scenario]'), function(b){
    b.addEventListener('click', function(){
      focusId = null;
      scenario = scenario === b.dataset.scenario ? null : b.dataset.scenario;
      setScenarioButtons();
      applyState();
      syncDots();
    });
  });

  Array.prototype.forEach.call(document.querySelectorAll('[data-layer]'), function(b){
    b.addEventListener('click', function(){
      var on = b.getAttribute('aria-pressed') !== 'true';
      b.setAttribute('aria-pressed', String(on));
      stage.classList.toggle('hide-' + b.dataset.layer, !on);
    });
  });

  new ResizeObserver(function(){ draw(); syncDots(); }).observe(stage);
})();
