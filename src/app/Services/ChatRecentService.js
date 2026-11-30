import { QueryTypes } from 'sequelize'
import sequelize from '../../database/connections/sequelize.js'

/**
 * Consulta as 10 últimas mensagens do chat, ordenadas por data decrescente.
 * Mantida aqui para que o Controller nunca toque no banco diretamente.
 */
export default {
    async recentes() {
        return sequelize.query(
            `SELECT id,
                    name,
                    ip,
                    message,
                    date
               FROM messages
              ORDER BY date DESC
              LIMIT 10`,
            { type: QueryTypes.SELECT }
        )
    }
}
