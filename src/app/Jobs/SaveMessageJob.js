import { createJob } from '../../utils/job.js'
import MessageModel from '../Models/MessageModel.js'
import redis from '../../database/connections/redis.js'

const CACHE_KEYS_TO_INVALIDATE = ['report:chat-recent', 'report:chat-ranking']

/**
 * Fila save-message. Disparado pelo Event chat:message do websocket: o websocket só distribui a mensagem
 * e entrega este job a um worker, que grava no Postgres (ip, name, message, date) fora do túnel.
 *
 * A invalidação do cache fica aqui porque é o worker quem executa o INSERT no banco:
 * só quem grava o dado sabe que ele mudou de fato. Se a invalidação ficasse no Event (websocket),
 * ela aconteceria antes da mensagem ser persistida, e uma requisição imediata ainda poderia
 * receber o dado antigo do banco (race condition). O worker invalida APÓS o commit.
 */
export default createJob({
    name: 'SaveMessageJob',
    handle: async (payload) => {
        const { ip, name, message, sentAt } = payload

        await MessageModel.create({ ip, name, message, date: new Date(sentAt) })

        await redis.del(...CACHE_KEYS_TO_INVALIDATE)

        console.log(`Mensagem de ${name} (${ip}) salva no Postgres; cache invalidado`)
    }
})
