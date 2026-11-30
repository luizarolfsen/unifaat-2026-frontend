import { createEvent } from '../../../utils/event.js'
import ProcessChatImageJob from '../../Jobs/ProcessChatImageJob.js'

/**
 * Chat: o client emite chat:image com o arquivo em base64.
 * O Event NÃO processa nada: só valida e despacha o job pesado para o worker.
 */
export default createEvent({
    name: 'chat:image',
    handle: async (payload, context) => {
        const name = String(payload?.name ?? '').trim()
        const room = String(payload?.room ?? 'geral').trim()
        const filename = String(payload?.filename ?? '').trim()
        const data = String(payload?.data ?? '').trim()

        if (!name || !filename || !data) {
            return
        }

        await ProcessChatImageJob.dispatch('images', { name, room, filename, data })
    }
})
