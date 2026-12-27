import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { sceneOfStory } from '../../crowd/config'
import { seenBefore } from '../../crowd/memory'
import type { Stage } from '../../crowd/stage'
import { initialView, type View } from '../../crowd/store'

const OPENING = seenBefore() ? 2.2 : 5.6
const never = () => () => {}
const before = () => initialView

/** Starts the crowd once the page is there, and builds it again if the screen turns. */
export function useStage(story: number) {
  const root = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const wanted = useRef(story)
  const kept = useRef<{ view: View; scene: number } | null>(null)
  const [build, setBuild] = useState(0)
  const [stage, setStage] = useState<Stage | null>(null)
  const [failed, setFailed] = useState(false)
  wanted.current = story

  /** Build the crowd again if the screen has turned. During an outage that waits until the power is back. */
  const refit = useCallback((current: Stage) => {
    const view = current.store.get()
    if (!current.outgrown || (view.phase !== 'ready' && view.phase !== 'loading')) return
    if (view.phase === 'ready') kept.current = { view, scene: current.scene }
    setBuild(count => count + 1)
  }, [])

  useEffect(() => {
    let live: Stage | null = null
    let gone = false
    let settling = 0
    const start = async () => {
      if (!root.current || !canvas.current || !track.current) return
      const { Stage } = await import('../../crowd/stage')
      if (gone || !root.current || !canvas.current || !track.current) return
      const last = kept.current
      const opened = await Stage.open({
        root: root.current, canvas: canvas.current, track: track.current, opening: OPENING,
        start: wanted.current >= 0 ? sceneOfStory(wanted.current) : last?.scene ?? null,
        keep: last ? { ...last.view, phase: 'loading', scene: -1, story: -1, beat: 0, answer: null, reading: null, round: last.view.round + (last.view.reading ? 1 : 0), verdict: null } : {},
      })
      if (gone) { opened.dispose(); return }
      live = opened
      setStage(opened)
    }
    start().catch(() => { if (!gone) setFailed(true) })

    const turned = () => {
      window.clearTimeout(settling)
      settling = window.setTimeout(() => { if (live) refit(live) }, 250)
    }
    window.addEventListener('resize', turned)
    return () => {
      gone = true
      window.clearTimeout(settling)
      window.removeEventListener('resize', turned)
      setStage(null)
      live?.dispose()
    }
  }, [build, refit])

  const view = useSyncExternalStore(stage?.store.subscribe ?? never, stage?.store.get ?? before)
  const { phase } = view
  useEffect(() => { if (stage && phase === 'ready') refit(stage) }, [stage, phase, refit])
  return { root, canvas, track, stage, view, failed }
}
