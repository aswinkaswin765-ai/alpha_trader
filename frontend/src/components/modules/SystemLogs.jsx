import { useEffect, useRef, useState } from 'react'
import { api } from '../../lib/apiClient'

const POLL_MS = 3000

/** Phosphor green — primary stream */
const PHOSPHOR = '#39ff14'
/** Amber alternate accent for level tags */
const AMBER = '#FFB000'

/**
 * @param {string | undefined} level
 */
function levelHue(level) {
  const L = (level ?? '').toUpperCase()
  if (L === 'ERROR' || L === 'CRITICAL') return '#FF3B30'
  if (L === 'WARN' || L === 'WARNING') return AMBER
  if (L === 'INFO') return PHOSPHOR
  return '#7AFF7A'
}

/**
 * @param {unknown} v
 */
function formatBracketTime(v) {
  if (v == null) return '--:--:--'
  const d = typeof v === 'number' ? new Date(v * 1000) : new Date(String(v))
  if (Number.isNaN(d.getTime())) return String(v).slice(11, 19) || '--:--:--'
  const hh = String(d.getHours()).padStart(2, '0')
  const mm = String(d.getMinutes()).padStart(2, '0')
  const ss = String(d.getSeconds()).padStart(2, '0')
  return `${hh}:${mm}:${ss}`
}

/**
 * 1980s UNIX-style log tail (GET /telemetry/system-logs). Newest at bottom; auto-scroll.
 */
export function SystemLogs() {
  const [lines, setLines] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const bottomRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    async function pull() {
      setLoading(true)
      setError(null)
      try {
        const { data } = await api.get('/telemetry/system-logs', { params: { limit: 200 } })
        const arr = Array.isArray(data) ? data : []
        if (!cancelled) setLines([...arr].reverse())
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'FETCH FAILED')
          setLines([])
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    pull()
    const id = window.setInterval(pull, POLL_MS)
    return () => {
      cancelled = true
      window.clearInterval(id)
    }
  }, [])

  useEffect(() => {
    if (!lines?.length) return
    const el = bottomRef.current
    el?.scrollIntoView({ block: 'end' })
  }, [lines])

  if (loading && lines === null) {
    return (
      <div className="border-2 border-black bg-black px-1 py-2 font-mono text-[10px]" style={{ color: PHOSPHOR }}>
        <span className="font-pixel text-[8px] uppercase">INIT /dev/log</span>
        <span className="cursor-block ml-1 inline-block text-[12px]" aria-hidden>
          _
        </span>
      </div>
    )
  }

  return (
    <div className="border-2 border-black bg-black">
      {error && (
        <div className="border-b-2 border-black bg-[#4A0000] px-1 py-1 font-mono text-[10px] text-[#FF9090]">
          [{formatBracketTime(Date.now())}] ERROR: {error}
        </div>
      )}
      {loading && (
        <div className="border-b-2 border-black px-1 py-0.5 font-mono text-[9px]" style={{ color: AMBER }}>
          STREAM
          <span className="cursor-block ml-1 inline-block" aria-hidden>
            _
          </span>
        </div>
      )}
      <div
        className="brutal-scroll brutal-scroll--dark max-h-[min(48vh,320px)] overflow-auto rounded-none px-1 py-1 font-mono text-[10px] leading-snug"
        style={{ color: PHOSPHOR }}
      >
        {lines?.length === 0 && (
          <div className="font-pixel text-[8px] uppercase opacity-80" style={{ color: AMBER }}>
            [00:00:00] WARN: NO LOG RECORDS
          </div>
        )}
        {lines?.map((row) => {
          const lv = levelHue(row.level)
          const ts = formatBracketTime(row.timestamp)
          const mod = row.module != null ? String(row.module) : '—'
          const msg = row.message != null ? String(row.message) : ''
          const lvl = row.level != null ? String(row.level).toUpperCase() : 'LOG'
          return (
            <div key={row.id} className="whitespace-pre-wrap break-words border-b border-[#154915] py-0.5">
              <span style={{ color: AMBER }}>[{ts}]</span>{' '}
              <span style={{ color: lv }} className="font-bold">
                {lvl}:
              </span>{' '}
              <span className="opacity-90" style={{ color: '#9AFF9A' }}>
                [{mod}]
              </span>{' '}
              <span>{msg}</span>
            </div>
          )
        })}
        <div ref={bottomRef} className="h-px w-full shrink-0" aria-hidden />
      </div>
    </div>
  )
}
