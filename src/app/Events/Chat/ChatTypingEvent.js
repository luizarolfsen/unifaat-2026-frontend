import { createEvent } from '../../../utils/event.js'

/**
 * Chat: o client emite chat:typing quando o usuário está digitando.
 * O Event só avisa os outros que fulano está digitando — não carrega texto.
 */
export default createEvent({
    name: 'chat:typing',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim()
        const room = String(payload?.room ?? 'geral').trim()

        if (!name) {
            return
        }

        await context.notify('chat:typing', { name, room })
    }
})
