import { useEffect, useRef, useState, type CSSProperties, type MouseEvent, type TouchEvent } from 'react'
import { CONTACT_STORY } from '../../crowd/config'
import type { Stage } from '../../crowd/stage'
import { CONTACT_BEAT, STORIES } from '../../crowd/stories'
import type { View } from '../../crowd/store'
import { projects } from '../../data/projects'
import { ContactForm } from './ContactForm'
import { list } from './copy'
import './film.css'

const SWIPE = 44
const WHEEL = 70
const KEYS: Readonly<Record<string, number>> = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1 }

/** Words that stand up one after another, like the people behind them. */
function Words({ text }: { text: string }) {
  return <>{text.split(' ').map((word, i) => <span key={i}><span className="word" style={{ '--turn': i } as CSSProperties}>{word}</span> </span>)}</>
}

interface Props { stage: Stage | null; view: View; open: boolean; onClose: () => void }

/** A project told in three moments, or the letter you can send. */
export function Film({ stage, view, open, onClose }: Props) {
  const { story, beat, scene } = view
  const contact = story === CONTACT_STORY
  const [said, setSaid] = useState({ story: -1, beat: 0 })
  const closeButton = useRef<HTMLButtonElement>(null)
  const opener = useRef<HTMLElement | null>(null)
  const swipe = useRef<{ x: number; y: number } | null>(null)
  const readyAt = useRef(0)
  const total = contact || story < 0 ? 1 : STORIES[story].length
  const current = said.story === story && said.beat === beat

  // The old words fall over before the new ones stand up.
  useEffect(() => {
    if (story < 0) { setSaid({ story: -1, beat: 0 }); return }
    const timer = window.setTimeout(() => setSaid({ story, beat }), stage?.still ? 0 : beat || said.story === story ? 400 : 750)
    return () => window.clearTimeout(timer)
  }, [story, beat, stage])

  useEffect(() => {
    if (!open) return
    const from = document.activeElement
    if (from instanceof HTMLElement && from !== document.body && !from.closest('[data-story]')) opener.current = from
    readyAt.current = performance.now() + 1200
    // It can only take focus once the colours have started to turn and the story is visible.
    const timer = window.setTimeout(() => closeButton.current?.focus({ preventScroll: true }), 150)
    return () => window.clearTimeout(timer)
  }, [open])

  // The button that opened the story can only take focus back once its scene is showing again.
  useEffect(() => {
    if (open || scene < 0 || !opener.current) return
    const { activeElement } = document
    if (!activeElement || activeElement === document.body || activeElement.closest('[data-story]')) opener.current.focus({ preventScroll: true })
    opener.current = null
  }, [open, scene])

  const tell = (next: number) => {
    if (!stage || contact || next < 0 || next >= total || next === beat || performance.now() < readyAt.current) return
    readyAt.current = performance.now() + (stage.still ? 0 : 750)
    stage.storyteller.tell(next)
  }
  const latest = useRef(tell)
  latest.current = tell
  const beatNow = useRef(beat)
  beatNow.current = beat

  useEffect(() => {
    if (!open) return
    let turned = 0
    let last = 0
    const onWheel = (event: WheelEvent) => {
      const now = performance.now()
      if (now - last > 180) turned = 0
      last = now
      if (now < readyAt.current) return
      turned += event.deltaY
      if (Math.abs(turned) < WHEEL) return
      latest.current(beatNow.current + Math.sign(turned))
      turned = 0
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') { onClose(); return }
      if (event.altKey || event.metaKey || event.ctrlKey) return
      const step = KEYS[event.key]
      if (!step || event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) return
      event.preventDefault()
      latest.current(beatNow.current + step)
    }
    window.addEventListener('wheel', onWheel, { passive: true })
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('wheel', onWheel)
      window.removeEventListener('keydown', onKey)
    }
  }, [open, onClose])

  const onTap = (event: MouseEvent) => {
    if (event.target instanceof Element && event.target.closest('button, a, form')) return
    if (window.getSelection()?.isCollapsed ?? true) tell(beat + 1)
  }
  const onTouchStart = ({ touches }: TouchEvent) => { swipe.current = { x: touches[0].clientX, y: touches[0].clientY } }
  const onTouchEnd = ({ changedTouches }: TouchEvent) => {
    if (!swipe.current) return
    const x = swipe.current.x - changedTouches[0].clientX
    const y = swipe.current.y - changedTouches[0].clientY
    swipe.current = null
    const distance = Math.abs(x) > Math.abs(y) ? x : y
    if (Math.abs(distance) > SWIPE) tell(beat + Math.sign(distance))
  }

  const project = said.story >= 0 && said.story !== CONTACT_STORY ? projects[said.story] : null
  const words = said.story === CONTACT_STORY ? CONTACT_BEAT : said.story >= 0 ? STORIES[said.story][said.beat] : null
  const last = said.beat === total - 1
  const code = project?.links?.[0]
  const name = contact ? 'Write to Tilak' : story >= 0 ? `How I built ${projects[story].title}` : 'Story'

  return (
    <section className={contact ? 'film contact' : 'film'} data-story role="dialog" aria-modal="true" aria-label={name} inert={!open} onClick={onTap} onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <div className="top">
        <div className="pegs">
          {!contact && story >= 0 && STORIES[story].map(({ title }, i) => <button key={title} aria-label={title} aria-current={i === beat ? 'step' : undefined} onClick={() => tell(i)} />)}
        </div>
        <button className="pill" ref={closeButton} onClick={onClose}>Close</button>
      </div>
      <div className="floor" data-floor="story" />
      <div className={current && open ? 'say up' : 'say'} aria-live="polite">
        {words && <h2 key={`${said.story}-${said.beat}`}><Words text={words.title} /></h2>}
        <div className="detail">
          {words && !contact && <>
            <p>{words.detail}</p>
            {project && last && <p>Built with {list(project.stack)}.</p>}
            <div className="picks">
              {!last && <button className="pill" onClick={() => tell(beat + 1)}>Keep going</button>}
              {last && code && <a href={code.href} target="_blank" rel="noreferrer">See the code</a>}
              {last && <span className="hint">Press Esc to go back.</span>}
            </div>
          </>}
          <div hidden={!contact}><ContactForm onSent={() => stage?.storyteller.celebrate()} onReset={() => stage?.storyteller.pose()} /></div>
        </div>
      </div>
    </section>
  )
}
