import { useEffect, useRef, useState } from 'react'

/**
 * @typedef {{ role: 'user' | 'ai', content: string }} SwarmMessage
 */

const OPENAI_CHAT_URL = 'https://api.openai.com/v1/chat/completions'
const DEFAULT_MODEL = 'gpt-4o-mini'

const SYSTEM_PROMPT =
  'You are the central cognitive engine of an algorithmic trading swarm. Respond in short, brutalist, command-line style sentences. Use uppercase for emphasis. Analyze financial queries coldly.'

/**
 * @param {SwarmMessage[]} hist
 */
function toChatMessages(hist) {
  return hist.map((m) => ({
    role: m.role === 'user' ? 'user' : 'assistant',
    content: m.content,
  }))
}

/**
 * @param {unknown} data
 */
function extractAssistantText(data) {
  const choice = data?.choices?.[0]
  const msg = choice?.message
  const c = msg?.content
  if (typeof c === 'string') return c.trim() || '> RESPONSE EMPTY. RETRY.'
  if (Array.isArray(c)) {
    const text = c
      .filter((p) => p && typeof p === 'object' && p.type === 'text' && typeof p.text === 'string')
      .map((p) => p.text)
      .join('')
    return text.trim() || '> RESPONSE EMPTY. RETRY.'
  }
  return '> RESPONSE EMPTY. RETRY.'
}

/**
 * Aggressive CLI uplink — OpenAI Chat Completions (ChatGPT-class models).
 */
export function SwarmTerminal() {
  /** @type {[SwarmMessage[], import('react').Dispatch<import('react').SetStateAction<SwarmMessage[]>>]} */
  const [history, setHistory] = useState(() => [
    { role: 'ai', content: 'SWARM UPLINK INITIALIZED. AWAITING DIRECTIVE.' },
  ])
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const endRef = useRef(null)

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' })
  }, [history, busy])

  /**
   * @param {import('react').FormEvent} e
   */
  async function onSubmit(e) {
    e.preventDefault()
    const line = input.trim()
    if (!line || busy) return

    const nextHist = [...history, { role: 'user', content: line }]
    setHistory(nextHist)
    setInput('')
    setBusy(true)

    const apiKey = import.meta.env.VITE_OPENAI_API_KEY
    if (!apiKey || String(apiKey).trim() === '') {
      setHistory((h) => [
        ...h,
        {
          role: 'ai',
          content: '> FATAL: NO API KEY. ADD VITE_OPENAI_API_KEY TO .env AND RESTART VITE.',
        },
      ])
      setBusy(false)
      return
    }

    const model =
      typeof import.meta.env.VITE_OPENAI_MODEL === 'string' && import.meta.env.VITE_OPENAI_MODEL.trim() !== ''
        ? import.meta.env.VITE_OPENAI_MODEL.trim()
        : DEFAULT_MODEL

    try {
      const messages = [{ role: 'system', content: SYSTEM_PROMPT }, ...toChatMessages(nextHist)]

      const res = await fetch(OPENAI_CHAT_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          messages,
        }),
      })

      const raw = await res.text()
      /** @type {unknown} */
      let data
      try {
        data = JSON.parse(raw)
      } catch {
        data = null
      }

      if (!res.ok) {
        const errMsg =
          (data &&
            typeof data === 'object' &&
            'error' in data &&
            data.error &&
            typeof data.error === 'object' &&
            'message' in data.error &&
            String(data.error.message)) ||
          raw.slice(0, 200) ||
          `HTTP ${res.status}`
        setHistory((h) => [...h, { role: 'ai', content: `> UPLINK ERROR: ${errMsg}` }])
        return
      }

      const reply = extractAssistantText(data)
      setHistory((h) => [...h, { role: 'ai', content: reply }])
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err)
      setHistory((h) => [...h, { role: 'ai', content: `> NETWORK FAILURE: ${msg}` }])
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex h-[min(44vh,340px)] min-h-[220px] flex-col rounded-none border-2 border-black bg-black">
      <div className="brutal-scroll brutal-scroll--dark flex-1 overflow-auto px-1 py-1 font-mono text-[11px] leading-snug">
        {history.map((m, i) =>
          m.role === 'user' ? (
            <div key={`${i}-u`} className="mb-2 border-l-4 border-[#FF6600] pl-2 text-[#FFB000]">
              <span className="select-none font-bold">OPERATOR@SWARM&gt; </span>
              <span className="break-words">{m.content}</span>
            </div>
          ) : (
            <div key={`${i}-a`} className="mb-2 break-words text-[#39ff14]">
              {m.content}
            </div>
          )
        )}
        {busy && (
          <div className="mb-2 font-bold uppercase tracking-wide text-[#FFB000]">
            <span className="cursor-block inline-block">[ PROCESSING... ]</span>
          </div>
        )}
        <div ref={endRef} className="h-px" aria-hidden />
      </div>

      <form
        onSubmit={onSubmit}
        className="flex shrink-0 gap-0 border-t-2 border-black bg-[#E6E6E3] p-0"
      >
        <label htmlFor="swarm-cmd" className="sr-only">
          Swarm command
        </label>
        <input
          id="swarm-cmd"
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy}
          placeholder="ENTER DIRECTIVE..."
          className="min-w-0 flex-1 rounded-none border-0 border-r-2 border-black bg-[#E8E4D9] px-2 py-2 font-mono text-[11px] text-black outline-none ring-0 placeholder:text-black/50 focus:ring-0 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={busy}
          className="font-pixel shrink-0 rounded-none border-0 bg-black px-4 py-2 text-[7px] font-normal uppercase leading-tight text-[#E6E6E3] transition-none hover:text-[#39ff14] active:bg-[#39ff14] active:text-black disabled:pointer-events-none disabled:opacity-50"
        >
          SUBMIT
        </button>
      </form>
    </div>
  )
}
