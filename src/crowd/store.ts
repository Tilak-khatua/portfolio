import type { Fact } from './facts'

export type Phase = 'loading' | 'ready' | 'falling' | 'dark'
export type HomeAnswer = 'who' | 'what' | 'time' | 'dance'
export interface Verdict { percent: number; right: boolean }

/** Everything the page needs to know about the crowd. */
export interface View {
  phase: Phase
  /** The scene we are resting on, or -1 while travelling. */
  scene: number
  story: number
  beat: number
  answer: HomeAnswer | null
  /** Percentage of the crowd standing on the right. */
  right: number
  verdict: Verdict | null
  picks: readonly number[]
  hits: number
  read: number
  /** Which piece of handwriting is up, and what you just called it. */
  round: number
  reading: string | null
  query: string | null
  calm: number
  facts: readonly Fact[]
  pulled: boolean
  recovered: boolean
}

export const initialView: View = {
  phase: 'loading', scene: -1, story: -1, beat: 0, answer: null, right: 50, verdict: null, picks: [], hits: 0, read: 0,
  round: 0, reading: null, query: null, calm: 0, facts: [], pulled: false, recovered: false,
}

export class Store {
  private view: View
  private readonly listeners = new Set<() => void>()

  constructor(start: Partial<View> = {}) {
    this.view = { ...initialView, ...start }
  }

  readonly get = () => this.view

  readonly subscribe = (listener: () => void) => {
    this.listeners.add(listener)
    return () => { this.listeners.delete(listener) }
  }

  set(change: Partial<View>) {
    const keys = Object.keys(change) as (keyof View)[]
    if (keys.every(key => Object.is(this.view[key], change[key]))) return
    this.view = { ...this.view, ...change }
    this.listeners.forEach(listener => listener())
  }
}
