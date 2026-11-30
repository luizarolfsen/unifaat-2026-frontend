import { z } from 'zod'
import { createTool } from '../../utils/tool.js'
import TaskModel from '../Models/TaskModel.js'

export default createTool({
    name: 'listar_tarefas',
    description:
        'Lista as tarefas (to-do) cadastradas no sistema, com nome e se já foram concluídas. ' +
        'Use quando perguntarem o que há para fazer, o que está pendente ou o que já foi concluído. ' +
        'Só leitura: não cria nem altera tarefas.',
    input: {
        status: z
            .enum(['todas', 'pendentes', 'concluidas'])
            .default('todas')
            .describe('Filtro: "pendentes" (não concluídas), "concluidas" ou "todas" (padrão).')
    },
    handle: async ({ status }) => {
        const where = {}

        if (status === 'pendentes') {
            where.is_done = false
        }

        if (status === 'concluidas') {
            where.is_done = true
        }

        const tasks = await TaskModel.findAll({
            where,
            order: [['id', 'DESC']],
            limit: 50,
            attributes: ['id', 'name', 'is_done']
        })

        return tasks.map((task) => task.toJSON())
    }
})
