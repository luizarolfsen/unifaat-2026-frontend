# Usa imagem oficial do Node 25
FROM node:25

# Entra de trabalho
WORKDIR /app

# Copia arquivos necessários para instalar as dependencia node_modules EM TEMPO DE BUILD
COPY src/package*.json ./
COPY src/_mcp.js ./
# O resto do código (app/Tools, app/Models, database/connections, utils...) entra pelo volume ./src:/app do compose

# Instala dependências + nodemon para "ouvir" as mudanças
RUN npm install -g nodemon && npm install

# A porta é publicada no docker compose: é por ela que o harness (Claude, Cursor...) chega no MCP

# Os argumentos (--transport, --port) vêm do "command" do compose e entram depois do script
ENTRYPOINT ["nodemon", "_mcp.js"]
