Nome: Luiza Rolfsen
RA: 6325257
GitHub: https://github.com/luizarolfsen/unifaat-2026-frontend

Invalidação no worker: A invalidação fica no worker porque é ele quem executa o INSERT no banco — só quem grava o dado sabe que ele mudou de fato. Se a invalidação ficasse no ChatMessageEvent (websocket), ela aconteceria antes da mensagem ser persistida, e uma requisição imediata ainda poderia receber o dado desatualizado do banco (race condition). O worker invalida as chaves report:chat-recent e report:chat-ranking com redis.del após o commit, garantindo que o próximo GET já busque os dados novos.

Redes do exporter: O nginx-exporter-container precisa estar nas duas redes. Ele entra na edge-network para alcançar o nginx pelo alias nginx_host (onde o stub_status está disponível na porta 8081, inacessível pelo host). Ele entra na data-network para ser alcançado pelo Prometheus, que só existe nessa rede. Sem a edge-network ele não resolve nginx_host; sem a data-network o Prometheus não consegue fazer o scrape do /metrics na porta 9113.

O que o stub_status mede: O stub_status mede métricas do próprio nginx: conexões ativas, conexões em espera, total de requisições aceitas e tratadas. Isso inclui requisições que o nginx resolve sozinho, como arquivos estáticos servidos direto do volume /var/www, que nunca chegam ao Node. O /metrics do nodeweb só enxerga o que passa pelo Express, ou seja, apenas as requisições que o nginx encaminha para o container nodeweb via proxy_pass. O stub_status cobre toda a borda, o /metrics do nodeweb cobre só a aplicação.
