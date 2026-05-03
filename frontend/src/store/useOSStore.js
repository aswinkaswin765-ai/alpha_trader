import { create } from 'zustand'

/**
 * Canonical module ids for the Single-Screen Quant OS (Phase 3 — five panels).
 */
export const MODULE_IDS = {
  CHART: 'chart',
  LEDGER: 'ledger',
  LOGS: 'logs',
  SENTIMENT: 'sentiment',
  TERMINAL: 'terminal',
}

/** @type {number} Default panel width when not specified */
export const DEFAULT_MODULE_WIDTH = 420

/**
 * @typedef {Object} OSModule
 * @property {string} id
 * @property {string} title
 * @property {boolean} isOpen
 * @property {number} x
 * @property {number} y
 * @property {number} zIndex
 * @property {number} width Panel width in px (clamped visually via max-width in shell)
 */

const clamp = (v, min, max) => Math.min(Math.max(v, min), max)

/**
 * Read viewport size safely (SSR / tests fall back to generous canvas).
 */
function getViewportBounds(moduleWidth, moduleHeight) {
  if (typeof window === 'undefined') {
    return { maxX: 1600, maxY: 900 }
  }
  const margin = 8
  return {
    maxX: Math.max(margin, window.innerWidth - moduleWidth - margin),
    maxY: Math.max(margin, window.innerHeight - moduleHeight - margin),
  }
}

/**
 * Initial layout: staggered grid so ~420px cards do not stack on the same origin.
 *
 * @returns {Record<string, OSModule>}
 */
function createInitialModules() {
  return {
    [MODULE_IDS.CHART]: {
      id: MODULE_IDS.CHART,
      title: 'MARKET / FEED',
      isOpen: true,
      x: 20,
      y: 28,
      zIndex: 10,
      width: 800,
    },
    [MODULE_IDS.LEDGER]: {
      id: MODULE_IDS.LEDGER,
      title: 'EXECUTION / LEDGER',
      isOpen: true,
      x: 468,
      y: 36,
      zIndex: 11,
      width: 600,
    },
    [MODULE_IDS.LOGS]: {
      id: MODULE_IDS.LOGS,
      title: 'SYSTEM / LOGS',
      isOpen: true,
      x: 24,
      y: 312,
      zIndex: 12,
      width: DEFAULT_MODULE_WIDTH,
    },
    [MODULE_IDS.SENTIMENT]: {
      id: MODULE_IDS.SENTIMENT,
      title: 'AI / DIAGNOSTICS',
      isOpen: true,
      x: 488,
      y: 296,
      zIndex: 13,
      width: DEFAULT_MODULE_WIDTH,
    },
    [MODULE_IDS.TERMINAL]: {
      id: MODULE_IDS.TERMINAL,
      title: 'SWARM / UPLINK',
      isOpen: true,
      x: 248,
      y: 148,
      zIndex: 14,
      width: DEFAULT_MODULE_WIDTH,
    },
  }
}

/**
 * Global operating-surface store: which modules exist, where they live,
 * and who is on top. Taskbar + draggable frames subscribe here.
 */
export const useOSStore = create((set) => ({
  /** Monotonic focus counter; assigned on pointer-down / focus */
  nextStackZ: 20,

  /** @type {Record<string, OSModule>} */
  modules: createInitialModules(),

  /**
   * Flip module visibility. When re-opened, it keeps its last x/y.
   */
  toggleModule: /** @param {string} id */ (id) =>
    set((state) => {
      const mod = state.modules[id]
      if (!mod) return state
      return {
        modules: {
          ...state.modules,
          [id]: { ...mod, isOpen: !mod.isOpen },
        },
      }
    }),

  /**
   * Promote a module to the top of the visual stack (highest z-index).
   */
  focusModule: /** @param {string} id */ (id) =>
    set((state) => {
      const mod = state.modules[id]
      if (!mod || !mod.isOpen) return state
      const z = state.nextStackZ + 1
      return {
        nextStackZ: z,
        modules: {
          ...state.modules,
          [id]: { ...mod, zIndex: z },
        },
      }
    }),

  /**
   * Hide a module without forgetting its geometry.
   */
  closeModule: /** @param {string} id */ (id) =>
    set((state) => {
      const mod = state.modules[id]
      if (!mod) return state
      return {
        modules: {
          ...state.modules,
          [id]: { ...mod, isOpen: false },
        },
      }
    }),

  /**
   * Persist drag end position. Width/height are approximate frame bounds
   * so modules stay mostly inside the 100vw×100vh canvas.
   */
  updateModulePosition: /** @param {string} id */ (id, x, y, width, height = 220) =>
    set((state) => {
      const mod = state.modules[id]
      if (!mod) return state
      const w = width ?? mod.width ?? DEFAULT_MODULE_WIDTH
      const { maxX, maxY } = getViewportBounds(w, height)
      return {
        modules: {
          ...state.modules,
          [id]: {
            ...mod,
            x: clamp(x, 0, maxX),
            y: clamp(y, 0, maxY),
          },
        },
      }
    }),
}))

/** Stable render order for draggable modules (matches switchboard). */
export const MODULE_ORDER = [
  MODULE_IDS.CHART,
  MODULE_IDS.LEDGER,
  MODULE_IDS.LOGS,
  MODULE_IDS.SENTIMENT,
  MODULE_IDS.TERMINAL,
]
