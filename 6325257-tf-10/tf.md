Nome: Luiza Carneiro Rolfsen
RA: 6325257
GitHub: https://github.com/luizarolfsen/unifaat-2026-frontend

Armadilha do dispatch: O método dispatch em utils/job.js chamava rabbit.close() no bloco finally sempre, independente de quem havia aberto a conexão. Quando o ChatImageEvent disparava o job de dentro do _websocket.js, o dispatch fechava a conexão RabbitMQ que o servidor websocket estava usando para receber mensagens do exchange, derrubando o chat inteiro. A correção foi verificar com rabbit.isConnected() antes do connect — se a conexão já estava aberta, o finally não a fecha, pois ela não pertence ao dispatch.
