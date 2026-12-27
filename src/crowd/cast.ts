import type { People } from './people'
import type { Dials, You } from './picture'
import type { Script } from './script'
import type { Store } from './store'
import type { Travel } from './travel'
import type { Plug } from './wire'

/** What every part of the show can reach. */
export interface Cast {
  readonly store: Store
  readonly people: People
  readonly script: Script
  readonly you: You
  readonly plug: Plug
  readonly dials: Dials
  readonly travel: Travel
  /** Seconds of show time so far. */
  readonly clock: { now: number }
  readonly still: boolean
  /** Whether the visitor can touch things right now. */
  isIdle: () => boolean
  /** Have the crowd take its places for a scene. */
  enter: (scene: number) => void
  /** Look again at how much room there is. */
  measure: () => void
}
