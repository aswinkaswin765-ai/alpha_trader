import { useEffect, useRef } from 'react'
import { CandlestickSeries, ColorType, createChart } from 'lightweight-charts'

const FIELD = '#E6E6E3'
const INK = '#000000'
const UP = '#00FF66'
const DOWN = '#CC0000'
const PHOSPHOR = '#39ff14'

/** @param {number} [n] */
export function generateDummyCandles(n = 100) {
  const stepSec = 3600
  const start = Math.floor(Date.now() / 1000) - n * stepSec
  const out = []
  let close = 100 + Math.random() * 8

  for (let i = 0; i < n; i++) {
    const open = close
    const delta = (Math.random() - 0.45) * 1.4
    close = Math.max(8, open + delta)
    const wick = 0.3 + Math.random() * 0.9
    const high = Math.max(open, close) + wick
    const low = Math.min(open, close) - wick
    out.push({
      time: start + i * stepSec,
      open,
      high,
      low,
      close,
    })
  }
  return out
}

/**
 * Brutalist TradingView lightweight-charts wrapper (dummy random-walk data until live feed).
 */
export function TradingChart() {
  const rootRef = useRef(null)

  useEffect(() => {
    const el = rootRef.current
    if (!el) return undefined

    const w = el.clientWidth
    const h = el.clientHeight || 280

    const chart = createChart(el, {
      width: w,
      height: h,
      layout: {
        background: { type: ColorType.Solid, color: FIELD },
        textColor: INK,
        fontSize: 11,
        fontFamily: "ui-monospace, 'Cascadia Code', 'Segoe UI Mono', monospace",
        attributionLogo: true,
      },
      grid: {
        vertLines: { color: INK, style: 0, visible: true },
        horzLines: { color: INK, style: 0, visible: true },
      },
      crosshair: {
        vertLine: { color: INK, width: 1, style: 0, labelBackgroundColor: INK },
        horzLine: { color: INK, width: 1, style: 0, labelBackgroundColor: INK },
      },
      rightPriceScale: {
        borderColor: INK,
        scaleMargins: { top: 0.08, bottom: 0.08 },
      },
      timeScale: {
        borderColor: INK,
        timeVisible: true,
        secondsVisible: false,
      },
    })

    const series = chart.addSeries(CandlestickSeries, {
      upColor: UP,
      downColor: DOWN,
      borderVisible: true,
      borderUpColor: INK,
      borderDownColor: INK,
      wickVisible: true,
      wickUpColor: INK,
      wickDownColor: INK,
    })

    series.setData(generateDummyCandles(100))

    const ro = new ResizeObserver((entries) => {
      const cw = entries[0]?.contentRect.width ?? el.clientWidth
      const ch = entries[0]?.contentRect.height ?? el.clientHeight
      chart.applyOptions({ width: Math.floor(cw), height: Math.floor(ch) })
    })
    ro.observe(el)

    return () => {
      ro.disconnect()
      chart.remove()
    }
  }, [])

  return (
    <div className="flex flex-col rounded-none border-2 border-black bg-[#E6E6E3]">
      <div className="flex items-center justify-between border-b-2 border-black bg-black px-1 py-0.5 font-mono text-[9px] uppercase text-[#E6E6E3]">
        <span>OHLC · SIM</span>
        <span className="font-pixel text-[7px]" style={{ color: PHOSPHOR }}>
          ● LIVE (STUB)
        </span>
      </div>
      <div ref={rootRef} className="h-[min(38vh,280px)] min-h-[200px] w-full rounded-none" />
    </div>
  )
}
