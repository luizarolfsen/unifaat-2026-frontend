import { createJob } from '../../utils/job.js'
import rabbit from '../../database/connections/rabbit.js'

export default createJob({
    name: 'ProcessChatImageJob',
    handle: async (payload) => {
        const { name, room, filename, data } = payload

        // Simula o trabalho pesado de gerar uma miniatura (3 s)
        // Para usar sharp de verdade: instale com "npm install sharp" em src/
        // e substitua o bloco abaixo pelo redimensionamento real
        await new Promise(resolve => setTimeout(resolve, 3000))

        // O data já vem como dataURL (base64): usamos ele mesmo como "thumb"
        const thumb = data

        // Avisa o resultado pelo exchange "results"; o _websocket.js assina esse exchange
        // e entrega o chat:image para a sala correta
        await rabbit.notify('results', 'chat:image', { name, room, filename, thumb })
    }
})
