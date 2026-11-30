/**
 * Tool: a unidade de execução do entrypoint MCP (o equivalente do Job do worker e do Event do websocket).
 * name: o identificador que a IA chama. description: o texto que a IA LÊ para decidir quando usar a tool:
 * é o "prompt" da tool, então escreva o que ela faz, quando usar e o que devolve.
 * input: o que a IA precisa enviar (schema zod; {} = não recebe nada).
 * handle(args): faz o trabalho e devolve um objeto; o entrypoint o transforma em texto para a IA.
 */
export function createTool({ name, description, input = {}, handle }) {
    if (!name || typeof name !== 'string') {
        throw new Error('Tool precisa receber um name válido.')
    }

    if (!description || typeof description !== 'string') {
        throw new Error(`Tool ${name} precisa de uma description: é ela que a IA lê para escolher a tool.`)
    }

    if (typeof handle !== 'function') {
        throw new Error(`Tool ${name} precisa receber um handle(args) válido.`)
    }

    return { name, description, input, handle }
}
