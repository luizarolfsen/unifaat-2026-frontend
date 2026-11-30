import redis from '../../../database/connections/redis.js'
import ChatRecentService from '../../Services/ChatRecentService.js'
import { cacheRequests } from '../../../utils/metrics.js'

const CACHE_KEY = 'report:chat-recent'
const CACHE_TTL_SECONDS = 60

/**
 * GET /api/mensagens/recentes: 10 últimas mensagens do chat com cache-aside no Redis.
 * Primeiro pergunta ao Redis (HIT); se não está lá (MISS), consulta o Postgres, grava com TTL e responde.
 * A flag cache:ativo liga e desliga o cache (POST /api/admin/cache).
 * O header X-Cache diz de onde veio a resposta.
 * A chave é invalidada pelo worker save-message ao gravar uma mensagem nova.
 */
export default async function RecentMessagesController(request, response) {
    try {
        const isCacheOn = (await redis.get('cache:ativo')) === '1'

        if (isCacheOn) {
            const cached = await redis.get(CACHE_KEY)

            if (cached) {
                cacheRequests.inc({ result: 'hit', endpoint: 'mensagens-recentes' })
                response.set('X-Cache', 'HIT')
                return response.json(JSON.parse(cached))
            }
        }

        const mensagens = await ChatRecentService.recentes()

        if (isCacheOn) {
            await redis.set(CACHE_KEY, JSON.stringify(mensagens), CACHE_TTL_SECONDS)
        }

        cacheRequests.inc({ result: 'miss', endpoint: 'mensagens-recentes' })
        response.set('X-Cache', 'MISS')
        return response.json(mensagens)
    } catch (error) {
        console.error(error)

        return response.status(500).json({
            error: 'Internal server error'
        })
    }
}
