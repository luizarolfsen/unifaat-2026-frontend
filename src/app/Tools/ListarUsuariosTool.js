import { z } from 'zod'
import { Op } from 'sequelize'
import { createTool } from '../../utils/tool.js'
import UserModel from '../Models/UserModel.js'

export default createTool({
    name: 'listar_usuarios',
    description:
        'Lista os usuários cadastrados no sistema (nome, cargo, cidade, UF e se estão ativos). ' +
        'Use quando perguntarem quem são os usuários, quem mora em determinada cidade ou estado, ' +
        'quem tem determinado cargo ou quantos usuários existem. Opcionalmente busca por trecho do nome. ' +
        'Só leitura: não devolve e-mail nem senha e não altera usuários.',
    input: {
        busca: z.string().optional().describe('Trecho do nome para filtrar (sem diferenciar maiúsculas). Se omitido, traz todos.'),
        limite: z.number().int().min(1).max(50).default(20).describe('Quantos usuários devolver (1 a 50). Padrão: 20.')
    },
    handle: async ({ busca, limite }) => {
        const where = {}

        if (busca) {
            where.name = { [Op.iLike]: `%${busca}%` }
        }

        const users = await UserModel.findAll({
            where,
            order: [['name', 'ASC']],
            limit: limite,
            attributes: ['id', 'name', 'job_title', 'city', 'state', 'is_active']
        })

        return users.map((user) => user.toJSON())
    }
})
