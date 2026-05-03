import { useEffect, useState } from 'react'
import { api } from '../../lib/apiClient'

const POLL_MS = 3000

const BULL = '#00FF66'
const BEAR = '#8B0000'
const BEIGE = '#E8E4D9'

/**
 * @param {unknown} c
 */
function confidence01(c) {
  if (c == null || c === '') return 0
  const n = Number(c)
  if (!Number.isFinite(n)) return 0
  if (n > 1) return Math.min(1, n / 100)
  return Math.max(0, Math.min(1, n))
}

/**
 * @param {unknown} v
 */
function fmtScore(v) {
  if (v == null) return '—'
  const n = Number(v)
  if (!Number.isFinite(n)) return String(v)
  return n.toFixed(2)
}

/**
 * @param {unknown} v
 */
function fmtUpdated(v) {
  if (v == null) return ''
  const d = typeof v === 'number' ? new Date(v * 1000) : new Date(String(v))
  if (Number.isNaN(d.getTime())) return String(v)
  return d.toISOString().replace('T', ' ').slice(0, 19)
}

/**
 * Hardware diagnostic sentiment grid (GET /telemetry/ai-sentiment-state).
 */
export function AISentiment() {
  const [assets, setAssets] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function pull() {
      setLoading(true)
      setError(null)
      try {
        const { data } = await api.get('/telemetry/ai-sentiment-state', { params: { limit: 100 } })
        if (!cancelled) setAssets(Array.isArray(data) ? data : [])
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'FETCH FAILED')
          setAssets([])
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

  if (loading && assets === null) {
    return (
      <div className="border-2 border-black bg-[#E8E4D9] px-1 py-2 font-pixel text-[8px] text-black">
        DIAG BUS SYNC
        <span className="cursor-block ml-1 inline-block" aria-hidden>
          _
        </span>
      </div>
    )
  }

  return (
    <div className="border-2 border-black bg-[#E8E4D9]">
      {error && (
        <div className="border-b-2 border-black bg-black px-1 py-1 font-pixel text-[7px] uppercase leading-snug text-[#FF6B6B]">
          {error}
        </div>
      )}
      {loading && (
        <div className="border-b-2 border-black bg-black px-1 py-0.5 font-pixel text-[7px] text-[#39ff14]">
          SCAN
          <span className="cursor-block ml-1 inline-block" aria-hidden>
            _
          </span>
        </div>
      )}
      <div className="brutal-scroll grid max-h-[min(52vh,380px)] gap-1 overflow-auto p-1 rounded-none">
        {assets?.length === 0 && (
          <div className="border-2 border-black bg-[#D8D4C8] px-1 py-3 text-center font-pixel text-[8px]">
            NO SENTIMENT ROWS
          </div>
        )}
        {assets?.map((a, idx) => {
          const bias = String(a.bias ?? '').toUpperCase()
          const bullish = bias === 'BULLISH'
          const bearish = bias === 'BEARISH'
          const fill = bullish ? BULL : bearish ? BEAR : BEIGE
          const ink = bullish || bearish ? '#000000' : '#000000'
          const pct = Math.round(confidence01(a.confidence) * 100)
          return (
            <article
              key={`${a.symbol ?? 'row'}-${idx}-${String(a.last_updated)}`}
              className="border-2 border-black shadow-[3px_3px_0_0_#000]"
              style={{ backgroundColor: fill, color: ink }}
            >
              <header className="flex items-start justify-between border-b-2 border-black bg-black px-1 py-0.5">
                <span className="font-pixel text-[8px] font-normal uppercase tracking-tight text-[#E8E4D9]">
                  {a.symbol ?? '—'}
                </span>
                <span className="font-mono text-[9px] font-bold uppercase text-[#39ff14]">{bias || 'N/A'}</span>
              </header>
              <div className="flex items-end gap-2 px-1 py-1">
                <span className="font-mono text-[34px] font-bold leading-none tracking-tighter md:text-[40px]">
                  {fmtScore(a.sentiment_score)}
                </span>
                <div className="min-w-0 flex-1 pb-1">
                  <div className="mb-0.5 flex justify-between font-mono text-[9px] uppercase">
                    <span>CONF</span>
                    <span>
                      {pct}
                      <span className="opacity-80">%</span>
                    </span>
                  </div>
                  <div className="h-3 border-2 border-black bg-black p-0">
                    <div
                      className="h-full border-r-2 border-black bg-[#FF6600]"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
              <footer className="border-t-2 border-black bg-black px-1 py-0.5 font-mono text-[9px] text-[#E8E4D9]">
                LAST: {fmtUpdated(a.last_updated)}
              </footer>
            </article>
          )
        })}
      </div>
    </div>
  )
}
