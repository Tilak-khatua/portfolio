/**
 * The write-ahead log of the site itself. Everything a visitor does is written
 * down first, so it survives the plug being pulled and the page reloading.
 */
export interface Memory {
  picks: readonly number[]
  hits: number
  read: number
  /** When the plug was pulled, or 0 if the power is on. */
  out: number
}

const KEY = 'tilak-log'
const VISITED = 'tilak-visited'
const OUTAGE_LASTS = 10 * 60 * 1000
const empty: Memory = { picks: [], hits: 0, read: 0, out: 0 }

function parse(text: string | null): Memory {
  const saved: unknown = JSON.parse(text ?? 'null')
  if (typeof saved !== 'object' || saved === null) return empty
  const { picks, hits, read, out } = saved as Record<string, unknown>
  return {
    picks: Array.isArray(picks) ? picks.filter((pick): pick is number => pick === 0 || pick === 1) : [],
    hits: typeof hits === 'number' ? hits : 0,
    read: typeof read === 'number' ? read : 0,
    out: typeof out === 'number' ? out : 0,
  }
}

export function remember(change: Partial<Memory>) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...parse(localStorage.getItem(KEY)), ...change }))
  } catch {
    // Storage can be blocked or full. The site works without it, it just forgets.
  }
}

/** What survived the last crash, or null if there wasn't one. */
export function recall(): Memory | null {
  try {
    const memory = parse(localStorage.getItem(KEY))
    return memory.out && Date.now() - memory.out < OUTAGE_LASTS ? memory : null
  } catch {
    return null
  }
}

export function seenBefore() {
  try {
    const seen = localStorage.getItem(VISITED) === '1'
    localStorage.setItem(VISITED, '1')
    return seen
  } catch {
    return false
  }
}
