import { useCallback, useEffect, type MouseEvent } from 'react'
import { CONTACT_STORY, LAST_SCENE, SCENE } from '../../crowd/config'
import { projects } from '../../data/projects'
import { Film } from './Film'
import { PlainSite } from './PlainSite'
import { Scenes } from './Scenes'
import { useRoute } from './useRoute'
import { useStage } from './useStage'

const TITLE = 'Tilak Khatua'
const KEYS: Readonly<Record<string, number>> = { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }

function titleOf(story: number) {
  if (story === CONTACT_STORY) return `Write to ${TITLE}`
  return story >= 0 ? `${projects[story].title}, by ${TITLE}` : TITLE
}

export function Site() {
  const { story, open, close } = useRoute()
  const { root, canvas, track, stage, view, failed } = useStage(story)
  const { phase } = view
  const telling = story >= 0 && view.story >= 0

  useEffect(() => { document.title = titleOf(story) }, [story])

  useEffect(() => {
    if (!stage || phase !== 'ready') return
    if (story >= 0) stage.storyteller.open(story)
    else stage.storyteller.close()
  }, [stage, phase, story])

  useEffect(() => {
    document.documentElement.classList.toggle('held', !failed && (phase !== 'ready' || story >= 0))
  }, [failed, phase, story])

  useEffect(() => {
    if (!stage || story >= 0) return
    const onKey = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLInputElement || event.metaKey || event.ctrlKey || event.altKey) return
      const step = KEYS[event.key]
      if (step) stage.next(step)
      else if (event.key === 'Home') stage.go(SCENE.home)
      else if (event.key === 'End') stage.go(LAST_SCENE)
      else return
      event.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [stage, story])

  const onClose = useCallback(() => close(), [close])
  const onTouchFloor = (event: MouseEvent) => {
    if (event.target instanceof Element && !event.target.closest('button, a, input, label, .film')) stage?.visitor.ripple()
  }

  if (failed) return <PlainSite />
  return (
    <>
      <div ref={track} aria-hidden="true" />
      <div className="site" ref={root} data-phase={phase} data-telling={story >= 0 || undefined} onClick={onTouchFloor}>
        <canvas ref={canvas} aria-hidden="true" />
        <main className="page">
          <header>
            <button onClick={() => stage?.go(SCENE.home)}>{TITLE}</button>
            <nav aria-label="Main">
              <button onClick={() => stage?.go(SCENE.guess)}>Work</button>
              <button onClick={() => stage?.go(SCENE.end)}>Contact</button>
            </nav>
          </header>
          <Scenes stage={stage} view={view} onOpen={open} />
          <Film stage={stage} view={view} open={telling} onClose={onClose} />
          <p className="waiting" role="status">{phase === 'loading' && 'Waiting for everyone else.'}</p>
          {phase === 'dark' && (
            <div className="dark">
              <p>You pulled the plug.</p>
              <button autoFocus onClick={() => stage?.outage.restore()}>Plug it back in</button>
            </div>
          )}
        </main>
      </div>
    </>
  )
}
