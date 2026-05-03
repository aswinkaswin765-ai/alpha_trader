import { useRef } from 'react'
import { motion } from 'framer-motion'
import { MODULE_IDS, MODULE_ORDER, useOSStore } from './store/useOSStore'
import { DraggableModule } from './components/DraggableModule'
import { AISentiment } from './components/modules/AISentiment'
import { LiveLedger } from './components/modules/LiveLedger'
import { SystemLogs } from './components/modules/SystemLogs'
import { TradingChart } from './components/modules/TradingChart'
import { SwarmTerminal } from './components/modules/SwarmTerminal'

const SPRING = { type: 'spring', stiffness: 400, damping: 25 }

/** Taskbar entries mirror MODULE_ORDER — single source of truth for labels */
const SWITCHBOARD = [
  { id: MODULE_IDS.CHART, label: 'FEED' },
  { id: MODULE_IDS.LEDGER, label: 'LEDGER' },
  { id: MODULE_IDS.LOGS, label: 'LOGS' },
  { id: MODULE_IDS.SENTIMENT, label: 'DIAG' },
  { id: MODULE_IDS.TERMINAL, label: 'UPLINK' },
]

/**
 * App — fixed 100vw×100vh "CRT canvas": no document scroll,
 * full-bleed retro brutalism + hardware switchboard.
 */
export default function App() {
  const canvasRef = useRef(null)
  const modulesById = useOSStore((s) => s.modules)
  const toggleModule = useOSStore((s) => s.toggleModule)

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#E6E6E3] font-ui text-black antialiased">
      {/* Analog desk: subtle vignette + static noise veil */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(ellipse 85% 65% at 50% 42%, transparent 45%, rgba(0,0,0,0.06) 100%)',
        }}
      />
      <div className="crt-noise pointer-events-none absolute inset-0 opacity-[0.14] mix-blend-multiply" />
      <div className="crt-scanlines pointer-events-none absolute inset-0" />

      {/* Workspace: modules float above the "glass" */}
      <main ref={canvasRef} className="relative z-[1] h-full w-full pb-24">
        {MODULE_ORDER.map((id) => {
          const m = modulesById[id]
          if (!m) return null
          return (
            <DraggableModule
              key={m.id}
              moduleId={m.id}
              title={m.title}
              isOpen={m.isOpen}
              x={m.x}
              y={m.y}
              zIndex={m.zIndex}
              width={m.width ?? 420}
              dragConstraintsRef={canvasRef}
            >
              {id === MODULE_IDS.CHART && <TradingChart />}
              {id === MODULE_IDS.LEDGER && <LiveLedger />}
              {id === MODULE_IDS.LOGS && <SystemLogs />}
              {id === MODULE_IDS.SENTIMENT && <AISentiment />}
              {id === MODULE_IDS.TERMINAL && <SwarmTerminal />}
            </DraggableModule>
          )
        })}
      </main>

      {/* Hardware switchboard — tactile toggles (no page scroll) */}
      <footer className="absolute bottom-0 left-0 right-0 z-[50] border-t-4 border-black bg-[#E6E6E3] px-3 py-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="hidden font-ui text-[10px] font-bold uppercase tracking-[0.28em] text-black/80 sm:inline">
              Switchboard
            </span>
            {SWITCHBOARD.map(({ id, label }) => {
              const open = modulesById[id]?.isOpen
              return (
                <motion.button
                  key={id}
                  type="button"
                  layout
                  transition={SPRING}
                  onClick={() => toggleModule(id)}
                  className={[
                    'font-pixel border-2 border-black px-3 py-2 text-[8px] uppercase shadow-[4px_4px_0_0_#000] transition-none',
                    'hover:brightness-95 active:translate-x-1 active:translate-y-1 active:shadow-[0_0_0_0_#000]',
                    open
                      ? 'bg-[#39ff14] text-black'
                      : 'bg-[#E6E6E3] text-black/80',
                  ].join(' ')}
                >
                  {label}
                </motion.button>
              )
            })}
          </div>
          <div className="font-pixel text-right text-[7px] leading-snug text-black/70">
            <span className="text-[#39ff14]">●</span> QUANT OS / PHASE 4
            <br />
            NO SCROLL · 100VH LOCK
          </div>
        </div>
      </footer>
    </div>
  )
}
