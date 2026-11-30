import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import MessageModel from '../Models/MessageModel.js'

export default createTool({
    name: 'ultimas_mensagens',
    description:
        'Lista as mensagens mais recentes gravadas no chat da turma (autor, texto e horário), da mais nova para a mais antiga. ' +
        'Use quando perguntarem o que foi dito no chat, o que a turma falou por último ou se alguém mandou determinada mensagem. ' +
        'Opcionalmente filtra por autor.',
    input: {
        limite: z.number().int().min(1).max(50).default(10).describe('Quantas mensagens devolver (1 a 50). Padrão: 10.'),
        autor: z.string().optional().describe('Nome exato do autor, para ver só as mensagens dele. Se omitido, traz de todos.')
    },
    handle: async ({ limite, autor }) => {
        const where = {}

        if (autor) {
            where.name = autor
        }

        const messages = await MessageModel.findAll({
            where,
            order: [['date', 'DESC']],
            limit: limite,
            attributes: ['name', 'message', 'date']
        })

        return messages.map((message) => message.toJSON())
    }
})
