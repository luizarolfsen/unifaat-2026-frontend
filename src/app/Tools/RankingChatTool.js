import { createTool } from '../../utils/tool.js'
import ChatReportService from '../Services/ChatReportService.js'

/**
 * Reaproveita o MESMO Service do GET /api/relatorio: a regra de negócio é uma só,
 * o controller HTTP e a Tool MCP são apenas duas portas de entrada para ela.
 */
export default createTool({
    name: 'ranking_do_chat',
    description:
        'Devolve o ranking do chat da turma: os 10 participantes que mais enviaram mensagens, ' +
        'com o total de mensagens de cada um e a data da última. ' +
        'Use quando perguntarem quem mais fala, quem é mais ativo, quem participa mais ou o placar do chat.',
    handle: async () => ChatReportService.ranking()
})
