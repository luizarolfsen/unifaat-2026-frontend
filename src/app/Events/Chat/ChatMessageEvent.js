import { createEvent } from '../../../utils/event.js'
import { ipOf } from '../../../utils/presence.js'
import SaveMessageJob from '../../Jobs/SaveMessageJob.js'
import AskAssistantJob, { BOT_NAME } from '../../Jobs/AskAssistantJob.js'

const ASSISTANT_PREFIX = '@ia '
const LIMIT_PER_MINUTE = 10
const ONE_MINUTE_MS = 60000

// Cada pergunta ao @ia gasta no Bedrock: limite simples por IP, em memória
const askedByIp = new Map()

function isOverLimit(ip) {
    const now = Date.now()
    const recent = (askedByIp.get(ip) || []).filter((time) => now - time < ONE_MINUTE_MS)

    recent.push(now)
    askedByIp.set(ip, recent)

    return recent.length > LIMIT_PER_MINUTE
}

/**
 * Chat: o client emite chat:message pelo túnel WebSocket.
 * O Event NÃO entrega nada na tela: só publica no exchange; cada servidor websocket recebe a cópia
 * na sua fila dinâmica e faz o io.emit para os clients dele (inclusive o autor).
 * Depois, dispara o job SaveMessageJob na fila save-message: quem grava no Postgres é um worker.
 * Se a mensagem começa com "@ia ", dispara também o AskAssistantJob na fila assistant: a resposta
 * volta ao chat sozinha, como mensagem do usuário bot.
 */
export default createEvent({
    name: 'chat:message',
    handle: async (payload, context) => {
        const text = String(payload?.text ?? '').trim()

        if (!text) {
            return
        }

        const name = String(payload?.name ?? '').trim() || 'anônimo'

        // Ninguém se passa pelo bot
        if (name.toLowerCase() === BOT_NAME.toLowerCase()) {
            return
        }

        const message = text.slice(0, 500)
        const sentAt = Date.now()
        const ip = ipOf(context.socket)

        await context.notify('chat:message', { name, text: message, sentAt })

        // Gravar no banco não é trabalho do websocket: entrega o job à fila save-message e segue
        await SaveMessageJob.dispatch('save-message', { ip, name, message, sentAt })

        if (!message.toLowerCase().startsWith(ASSISTANT_PREFIX)) {
            return
        }

        const question = message.slice(ASSISTANT_PREFIX.length).trim()

        if (!question) {
            return
        }

        if (isOverLimit(ip)) {
            await context.notify('chat:message', { name: BOT_NAME, text: `@${name} muitas perguntas seguidas, espere um minuto.`, sentAt: Date.now() })
            return
        }

        // A resposta leva segundos (Claude + Tools): é trabalho de worker, não do websocket
        await AskAssistantJob.dispatch('assistant', { name, question })
    }
})
