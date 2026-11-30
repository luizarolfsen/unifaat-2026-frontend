import fs from 'node:fs/promises'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * Lê app/Tools e devolve a lista de Tools. É o equivalente do loadEvents/loadJobs:
 * o entrypoint não conhece nenhuma Tool; Tool nova = arquivo novo na pasta.
 */
export default async function loadTools(toolsPath) {
    const files = await fs.readdir(toolsPath)
    const tools = {}

    for (const file of files) {
        if (!file.endsWith('.js')) {
            continue
        }

        const toolModule = await import(pathToFileURL(path.join(toolsPath, file)).href)
        const tool = toolModule.default

        if (!tool || typeof tool.handle !== 'function') {
            continue
        }

        if (tools[tool.name]) {
            throw new Error(`Tool duplicada: ${tool.name} (${file})`)
        }

        tools[tool.name] = tool
    }

    return Object.values(tools)
}
