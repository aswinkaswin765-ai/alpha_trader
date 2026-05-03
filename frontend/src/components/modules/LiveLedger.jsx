import { useEffect, useState } from 'react'
import { api } from '../../lib/apiClient'

const POLL_MS = 3000

/** @param {unknown} t */
function isLongSide(t) {
  if (t == null) return false
  const s = String(t).toUpperCase()
  if (s === '0' || s === 'BUY' || s === 'LONG') return true
  if (s === '1' || s === 'SELL' || s === 'SHORT') return false
  return /BUY|LONG/i.test(s)
}

/** @param {unknown} v */
function fmtNum(v) {
  if (v == null || v === '') return '—'
  const n = Number(v)
  return Number.isFinite(n) ? n.toFixed(5) : String(v)
}

/** @param {unknown} v */
function fmtTs(v) {
  if (v == null) return '—'
  const d = typeof v === 'number' ? new Date(v * 1000) : new Date(String(v))
  if (Number.isNaN(d.getTime())) return String(v)
  return d.toISOString().replace('T', ' ').slice(0, 19)
}

/**
 * Dot-matrix style live positions ledger (GET /execution/live-positions).
 */
export function LiveLedger() {
  const [rows, setRows] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function pull() {
      setLoading(true)
      setError(null)
      try {
        const { data } = await api.get('/execution/live-positions')
        if (!cancelled) setRows(Array.isArray(data) ? data : [])
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : 'FETCH FAILED')
          setRows([])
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

  if (loading && rows === null) {
    return (
      <div className="border-2 border-black bg-[#E8E4D9] px-1 py-2 font-pixel text-[8px] text-black">
        SYNCING LEDGER
        <span className="cursor-block ml-1 inline-block" aria-hidden>
          _
        </span>
      </div>
    )
  }

  return (
    <div className="border-2 border-black bg-[#E8E4D9]">
      {error && (
        <div className="border-b-2 border-black bg-[#8B0000] px-1 py-1 font-pixel text-[7px] uppercase leading-snug text-[#FFD0D0]">
          {error}
        </div>
      )}
      {loading && (
        <div className="border-b-2 border-black bg-black px-1 py-0.5 font-pixel text-[7px] text-[#39ff14]">
          POLL
          <span className="cursor-block ml-1 inline-block" aria-hidden>
            _
          </span>
        </div>
      )}
      <div className="brutal-scroll max-h-[min(48vh,320px)] overflow-auto rounded-none">
        <table className="w-full border-collapse font-mono text-[10px] leading-tight text-black">
          <thead className="sticky top-0 z-[1]">
            <tr>
              {['TICKET', 'SYMBOL', 'TYPE', 'VOL', 'OPEN', 'SL', 'TP', 'STAMP'].map((h) => (
                <th
                  key={h}
                  className="border-b-2 border-black bg-black px-0 py-0.5 text-left font-normal uppercase text-[#E8E4D9]"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows?.length === 0 && (
              <tr>
                <td colSpan={8} className="border-b border-black bg-[#DDD8C8] px-0 py-2 font-pixel text-[7px]">
                  NO OPEN ROWS
                </td>
              </tr>
            )}
            {rows?.map((r, i) => {
              const long = isLongSide(r.type)
              const sideCls = long
                ? 'text-[#008f11] font-semibold'
                : 'text-[#B00020] font-semibold'
              const rowBg = i % 2 === 0 ? 'bg-[#E8E4D9]' : 'bg-[#D8D4C8]'
              return (
                <tr key={`${r.ticket}-${i}`} className={rowBg}>
                  <td className={`border-b border-black px-0 py-0.5 font-mono ${sideCls}`}>{r.ticket}</td>
                  <td className={`border-b border-black px-0 py-0.5 font-mono ${sideCls}`}>{r.symbol}</td>
                  <td className="border-b border-black px-0 py-0.5 font-mono uppercase text-black">{String(r.type)}</td>
                  <td className="border-b border-black px-0 py-0.5 font-mono">{fmtNum(r.volume)}</td>
                  <td className="border-b border-black px-0 py-0.5 font-mono">{fmtNum(r.price_open)}</td>
                  <td className="border-b border-black px-0 py-0.5 font-mono">{fmtNum(r.sl)}</td>
                  <td className="border-b border-black px-0 py-0.5 font-mono">{fmtNum(r.tp)}</td>
                  <td className="border-b border-black px-0 py-0.5 font-mono text-[9px]">{fmtTs(r.timestamp)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
