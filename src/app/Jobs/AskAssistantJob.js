import { createJob } from '../../utils/job.js'
import rabbit from '../../database/connections/rabbit.js'
import AssistantService from '../Services/AssistantService.js'

// O exchange que os websockets assinam (o mesmo do --exchange do compose) e o "usuário" que fala em nome da IA
const CHAT_EXCHANGE = 'notifications'
export const BOT_NAME = '🤖 ia'
const MAX_ANSWER_LENGTH = 1500

// Pergunta ao agente (Claude + Tools do MCP) e monta o texto; se falhar, o bot avisa em vez de ficar mudo
async function answerOf(name, question) {
    try {
        const { answer, tools } = await AssistantService.ask(question)
        const used = tools.length > 0 ? `\n🔧 ${tools.map((tool) => tool.name).join(', ')}` : ''

        return `@${name} ${answer}`.slice(0, MAX_ANSWER_LENGTH) + used
    } catch (error) {
        console.error(error)

        return `@${name} não consegui consultar o sistema agora.`
    }
}

/**
 * Fila assistant. Disparado pelo Event chat:message quando alguém escreve "@ia pergunta": o websocket não
 * espera o Claude (leva segundos), entrega este job a um worker. O worker é o cliente MCP: pergunta ao Claude
 * (Bedrock), que usa as Tools do nodemcp, e publica a resposta no MESMO exchange do chat, como o usuário bot.
 */
export default createJob({
    name: 'AskAssistantJob',
    handle: async (payload) => {
        const { name, question } = payload
        const text = await answerOf(name, question)

        await rabbit.notify(CHAT_EXCHANGE, 'chat:message', { name: BOT_NAME, text, sentAt: Date.now() })

        console.log(`@ia respondeu a ${name}`)
    }
})
