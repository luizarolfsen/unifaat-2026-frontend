import { useEffect, useRef, useState } from "react"
import type { ChangeEvent, FormEvent, KeyboardEvent, MouseEvent } from "react"
import { io } from "socket.io-client"
import type { Socket } from "socket.io-client"
import type { ChatFeedItem, ChatJoin, ChatMessage, OnlineUser } from "../types/chat"
import { LoadButton } from "./LoadButton"

// Os botões de reação: clicar manda o emoji como mensagem
const EMOJIS = [
    { emoji: "🔥", label: "fogo" },
    { emoji: "💣", label: "bomba" },
    { emoji: "😉", label: "piscar" },
    { emoji: "💧", label: "água" },
    { emoji: "🎉", label: "festa" },
]

// O assistente é um "usuário" do chat: quem escreve @ia pergunta e a resposta volta como mensagem dele
const BOT_NAME = "🤖 ia"
const ASSISTANT_MENTION = "@ia "
const BOT_TIMEOUT_MS = 40000

function formatTime(sentAt: number): string {
    return new Date(sentAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })
}

// O chat (sem login): primeiro o nome, depois a sala. As mensagens chegam pelo túnel WebSocket
// (nginx → websocket → RabbitMQ) e o React só mostra o estado.
export function ChatApp() {
    const [nameDraft, setNameDraft] = useState("")
    const [name, setName] = useState("")
    const [isJoined, setIsJoined] = useState(false)
    const [feed, setFeed] = useState<ChatFeedItem[]>([])
    const [text, setText] = useState("")
    const [isConnected, setIsConnected] = useState(false)
    const [online, setOnline] = useState<OnlineUser[]>([])
    const [isBotThinking, setIsBotThinking] = useState(false)
    const [isMentionDismissed, setIsMentionDismissed] = useState(false)

    // Referências: o socket vive no heap (não renderiza) e o fim da lista é um elemento do HTML
    const socketRef = useRef<Socket | null>(null)
    const listRef = useRef<HTMLDivElement>(null)

    // Efeito 1: depois de entrar na sala, abre o túnel; a limpeza fecha a conexão
    useEffect(() => {
        if (!isJoined) {
            return
        }

        // Só WebSocket (sem polling): o nginx reparte as conexões entre as réplicas sem precisar de sticky
        const socket = io({ transports: ["websocket"] })

        // Ao conectar (e ao reconectar) o client diz o nome: o servidor guarda no socket e publica a presença
        const aoConectar = () => {
            setIsConnected(true)
            socket.emit("chat:join", { name })
        }
        const aoDesconectar = () => setIsConnected(false)
        const aoReceber = (message: ChatMessage) => {
            setFeed(current => [...current, { kind: "message", message }])

            // A resposta do bot chegou: some o "pensando"
            if (message.name === BOT_NAME) {
                setIsBotThinking(false)
            }
        }
        const aoEntrarAlguem = (join: ChatJoin) => setFeed(current => [...current, { kind: "join", join }])
        const aoReceberOnline = (users: OnlineUser[]) => setOnline(users)

        socket.on("connect", aoConectar)
        socket.on("disconnect", aoDesconectar)
        socket.on("chat:message", aoReceber)
        socket.on("chat:joined", aoEntrarAlguem)
        socket.on("presence:list", aoReceberOnline)

        socketRef.current = socket

        return () => {
            socket.off("connect", aoConectar)
            socket.off("disconnect", aoDesconectar)
            socket.off("chat:message", aoReceber)
            socket.off("chat:joined", aoEntrarAlguem)
            socket.off("presence:list", aoReceberOnline)
            socket.disconnect()
        }
    }, [isJoined, name])

    // Efeito 2: depois de a tela atualizar com a mensagem nova, rola só a caixa do chat até o fim
    // (scrollIntoView rolaria a janela inteira, por isso rolamos o próprio container)
    useEffect(() => {
        const list = listRef.current
        if (!list) return
        list.scrollTo({ top: list.scrollHeight, behavior: "smooth" })
    }, [feed, isBotThinking])

    // Efeito 3: se o bot não responder em 40 s (worker fora do ar), para de esperar
    useEffect(() => {
        if (!isBotThinking) {
            return
        }

        const timer = setTimeout(() => setIsBotThinking(false), BOT_TIMEOUT_MS)

        return () => clearTimeout(timer)
    }, [isBotThinking])

    // Entrar: guarda o nome e liga o efeito do túnel
    function aoEntrar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const trimmed = nameDraft.trim()

        if (!trimmed) {
            return
        }

        setName(trimmed)
        setIsJoined(true)
    }

    // Enviar: emite pelo túnel e limpa o campo; a mensagem só aparece quando VOLTA do exchange
    function aoEnviar(event: FormEvent<HTMLFormElement>) {
        event.preventDefault()

        const trimmed = text.trim()

        if (!trimmed || !isConnected) {
            return
        }

        // A pergunta vai para a sala como qualquer mensagem; o servidor vê o @ia e chama o assistente
        if (trimmed.toLowerCase().startsWith(ASSISTANT_MENTION)) {
            setIsBotThinking(true)
        }

        socketRef.current?.emit("chat:message", { name, text: trimmed })
        setText("")
    }

    // Digitar: qualquer letra nova reabre o menu de @
    function aoDigitar(event: ChangeEvent<HTMLInputElement>) {
        setText(event.target.value)
        setIsMentionDismissed(false)
    }

    // Escolher o @ia no menu: troca o "@" (ou "@i") digitado por "@ia " e segue escrevendo
    function aoEscolherMencao() {
        setText(current => current.replace(/@\w*$/, ASSISTANT_MENTION))
    }

    // Enter no campo com o menu aberto escolhe o @ia em vez de enviar; Esc fecha o menu
    function aoTeclar(event: KeyboardEvent<HTMLInputElement>) {
        if (!isMentionOpen) {
            return
        }

        if (event.key === "Enter" || event.key === "Tab") {
            event.preventDefault()
            aoEscolherMencao()
            return
        }

        if (event.key === "Escape") {
            setIsMentionDismissed(true)
        }
    }

    // Clique no item do menu: o mousedown não tira o foco do campo
    function aoClicarMencao(event: MouseEvent<HTMLButtonElement>) {
        event.preventDefault()
        aoEscolherMencao()
    }

    // Clique no emoji: o handler lê qual foi (data-emoji) e emite pelo túnel, igual ao envio do texto
    function aoClicarEmoji(event: MouseEvent<HTMLButtonElement>) {
        const emoji = event.currentTarget.dataset.emoji

        if (!emoji || !isConnected) {
            return
        }

        socketRef.current?.emit("chat:message", { name, text: emoji })
    }

    if (!isJoined) {
        return (
            <form className="card" onSubmit={aoEntrar}>
                <div className="card-body d-flex flex-column gap-3">
                    <label className="form-label mb-0" htmlFor="chat-name">Seu nome</label>
                    <input
                        id="chat-name"
                        className="form-control"
                        value={nameDraft}
                        onChange={event => setNameDraft(event.target.value)}
                        placeholder="Como você quer aparecer?"
                        maxLength={30}
                        autoFocus
                    />
                    <button className="btn btn-primary" type="submit">Entrar na sala</button>
                </div>
            </form>
        )
    }

    // Menu de menção: aparece enquanto o texto termina em "@" (ou "@i", "@ia" sem espaço) e o aluno não fechou
    const mentionFragment = text.match(/(?:^|\s)@(\w*)$/)?.[1]
    const isMentionOpen = mentionFragment !== undefined && "ia".startsWith(mentionFragment.toLowerCase()) && !isMentionDismissed

    const statusClass = isConnected ? "text-bg-success" : "text-bg-secondary"
    const statusLabel = isConnected ? "conectado" : "conectando..."

    return (
        <>
        <div className="card">
            <div className="card-header d-flex justify-content-between align-items-center">
                <strong>Sala geral · {name}</strong>
                <span className={`badge ${statusClass}`}>{statusLabel}</span>
            </div>

            <div ref={listRef} className="card-body" style={{ height: "55vh", overflowY: "auto" }}>
                {feed.length === 0 && <p className="text-muted">Nenhuma mensagem ainda. Escreva a primeira.</p>}

                {feed.map(item => {
                    if (item.kind === "join") {
                        const who = item.join.name === name ? "Você" : item.join.name

                        return (
                            <p key={`join-${item.join.sentAt}-${item.join.name}`} className="text-center my-2">
                                {/* Mensagem de sistema: cor própria (verde), diferente das bolhas dos participantes */}
                                <span className="badge rounded-pill bg-success-subtle text-success-emphasis fw-normal px-3 py-2">
                                    ➜ {who} entrou na sala · {formatTime(item.join.sentAt)}
                                </span>
                            </p>
                        )
                    }

                    const message = item.message
                    const isMine = message.name === name
                    const isBot = message.name === BOT_NAME
                    const align = isMine ? "align-items-end" : "align-items-start"
                    const bubble = isMine ? "bg-primary text-white" : isBot ? "bg-success-subtle text-success-emphasis" : "bg-light"
                    const isEmoji = EMOJIS.some(emojiItem => emojiItem.emoji === message.text)
                    const size = isEmoji ? "fs-1" : ""

                    return (
                        <div key={`${message.sentAt}-${message.name}-${message.text}`} className={`d-flex flex-column ${align} mb-2`}>
                            <small className="text-muted">{isMine ? "você" : message.name} · {formatTime(message.sentAt)}</small>
                            <span className={`rounded-3 px-3 py-2 ${bubble} ${size}`} style={{ maxWidth: "75%", whiteSpace: "pre-wrap" }}>{message.text}</span>
                        </div>
                    )
                })}


                {isBotThinking && <p className="text-muted small mb-0">{BOT_NAME} está consultando as Tools do servidor MCP...</p>}
            </div>

            <div className="card-footer d-flex gap-2 pb-0 border-top-0">
                {EMOJIS.map(item => (
                    <button
                        key={item.emoji}
                        type="button"
                        className="btn btn-outline-secondary fs-4 py-0"
                        data-emoji={item.emoji}
                        title={item.label}
                        aria-label={item.label}
                        disabled={!isConnected}
                        onClick={aoClicarEmoji}
                    >
                        {item.emoji}
                    </button>
                ))}
            </div>

            <form className="card-footer d-flex gap-2 position-relative" onSubmit={aoEnviar}>
                {isMentionOpen && (
                    <div className="list-group position-absolute bottom-100 start-0 ms-3 mb-1 shadow-sm">
                        <button type="button" className="list-group-item list-group-item-action" onMouseDown={aoClicarMencao}>
                            <strong>@ia</strong> <small className="text-muted">pergunte sobre tarefas, usuários e mensagens · Enter</small>
                        </button>
                    </div>
                )}

                <input
                    className="form-control"
                    value={text}
                    onChange={aoDigitar}
                    onKeyDown={aoTeclar}
                    placeholder="Digite uma mensagem... ou @ para chamar a IA"
                    maxLength={500}
                    autoFocus
                />
                <button className="btn btn-primary" type="submit" disabled={!isConnected}>Enviar</button>
            </form>
        </div>

        <div className="card mt-3">
            <div className="card-header"><strong>Online agora ({online.length})</strong></div>

            <ul className="list-group list-group-flush">
                {online.length === 0 && <li className="list-group-item text-muted">Ninguém por aqui ainda.</li>}

                {online.map(user => {
                    const isMe = user.name === name

                    return (
                        <li key={user.id} className="list-group-item d-flex justify-content-between align-items-center">
                            <span>🟢 {user.name}{isMe ? " (você)" : ""}</span>
                            <code>{user.ip}</code>
                        </li>
                    )
                })}
            </ul>
        </div>

        <LoadButton />
        </>
    )
}
