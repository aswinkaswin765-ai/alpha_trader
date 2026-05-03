import { useDragControls, motion } from 'framer-motion'
import { useCallback } from 'react'
import { useOSStore } from '../store/useOSStore'

/** Heavy mechanical UI motion — consistent across the OS shell */
const SPRING = { type: 'spring', stiffness: 400, damping: 25 }

/**
 * DraggableModule — brutalist "hardware card" window chrome.
 *
 * - Drag is restricted to the title bar (useDragControls) so body content
 *   can later host interactive controls without accidental drags.
 * - Pointer down on the shell focuses stacking order via the Zustand store.
 * - Close collapses the module (taskbar can reopen it).
 *
 * @param {Object} props
 * @param {string} props.moduleId
 * @param {string} props.title
 * @param {boolean} props.isOpen
 * @param {number} props.x
 * @param {number} props.y
 * @param {number} props.zIndex
 * @param {number} [props.width] Panel width in px
 * @param {import('react').RefObject<Element | null>} [props.dragConstraintsRef]
 * @param {import('react').ReactNode} [props.children]
 */
export function DraggableModule({
  moduleId,
  title,
  isOpen,
  x,
  y,
  zIndex,
  width = 420,
  dragConstraintsRef,
  children = null,
}) {
  const focusModule = useOSStore((s) => s.focusModule)
  const closeModule = useOSStore((s) => s.closeModule)
  const updateModulePosition = useOSStore((s) => s.updateModulePosition)

  const dragControls = useDragControls()

  const onBringForward = useCallback(
    /** @param {import('react').PointerEvent} e */
    (e) => {
      // Left-button / pen primary only — avoids stealing focus on context menus.
      if (e.button !== 0) return
      focusModule(moduleId)
    },
    [focusModule, moduleId]
  )

  const onDragEnd = useCallback(
    /**
     * @param {MouseEvent | TouchEvent | PointerEvent} _e
     * @param {import('framer-motion').PanInfo} info
     */
    (_e, info) => {
      updateModulePosition(moduleId, x + info.offset.x, y + info.offset.y, width)
    },
    [moduleId, updateModulePosition, x, y, width]
  )

  if (!isOpen) return null

  return (
    <motion.div
      className="absolute box-border max-w-[92vw] select-none border-4 border-black bg-[#E6E6E3] shadow-[4px_4px_0_0_#000]"
      style={{
        width,
        zIndex,
        left: 0,
        top: 0,
        willChange: 'transform',
      }}
      initial={false}
      animate={{ x, y }}
      transition={SPRING}
      drag
      dragConstraints={dragConstraintsRef}
      dragControls={dragControls}
      dragListener={false}
      dragMomentum={false}
      dragElastic={0}
      onDragEnd={onDragEnd}
      onPointerDown={onBringForward}
      whileDrag={{
        boxShadow: '2px 2px 0 0 #000000',
      }}
      role="dialog"
      aria-label={title}
    >
      {/* Title strip: hazard cadence + drag actuator */}
      <div
        className="flex cursor-grab items-center justify-between border-b-4 border-black bg-[repeating-linear-gradient(135deg,#000000_0px,#000000_8px,#E6E6E3_8px,#E6E6E3_16px)] active:cursor-grabbing"
        onPointerDown={(e) => {
          e.stopPropagation()
          onBringForward(e)
          dragControls.start(e)
        }}
      >
        <p className="font-ui max-w-[70%] truncate px-3 py-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[#E6E6E3] mix-blend-difference">
          {title}
        </p>
        <button
          type="button"
          aria-label={`Close ${title}`}
          className="font-pixel mr-2 h-9 w-9 border-2 border-black bg-[#39ff14] text-[10px] font-normal leading-none text-black shadow-[4px_4px_0_0_#000] transition-none hover:bg-[#00E676] active:translate-x-1 active:translate-y-1 active:shadow-[0_0_0_0_#000]"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => closeModule(moduleId)}
        >
          ×
        </button>
      </div>

      {/* Content well: child modules own padding; brutal scroll lives inside panels */}
      <div className="min-h-[160px] max-h-[min(60vh,440px)] overflow-hidden border-t-0 border-black">
        {children ?? (
          <p className="p-2 font-pixel text-[8px] leading-relaxed text-black/60">
            AWAIT CONTENT · SLOT `{moduleId}`
          </p>
        )}
      </div>
    </motion.div>
  )
}
