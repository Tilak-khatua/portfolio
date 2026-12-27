import { useEffect, useState, type ReactNode } from 'react'
import { CONTACT_STORY, SCENE } from '../../crowd/config'
import { GLYPHS } from '../../crowd/shapes'
import type { Stage } from '../../crowd/stage'
import type { View } from '../../crowd/store'
import { projects } from '../../data/projects'
import { farewell, guessNote, HOME_QUESTIONS, homeAnswer, LINES, LINKS, QUERIES, type Result } from './copy'

interface Props { stage: Stage | null; view: View; onOpen: (story: number) => void }

function Scene({ index, view, children }: { index: number; view: View; children: ReactNode }) {
  return <section className={view.scene === index ? 'scene on' : 'scene'} data-scene={index}>{children}</section>
}

const Floor = ({ scene }: { scene: number }) => <div className="floor" data-floor={scene} />

function About({ index, onOpen }: { index: number; onOpen: (story: number) => void }) {
  const { title, year } = projects[index]
  return (
    <div className="foot">
      <p className="about"><b>{title}</b> {year}<span>{LINES[index]}</span></p>
      <button className="pill" onClick={() => onOpen(index)} aria-label={`How I built ${title}`}>How I built it</button>
    </div>
  )
}

function Home({ stage, view }: Props) {
  const touch = !window.matchMedia('(hover: hover)').matches
  return (
    <Scene index={SCENE.home} view={view}>
      <h1 className="unseen">Tilak Khatua</h1>
      <Floor scene={SCENE.home} />
      <div className="foot">
        <p className="intro" role="status">{homeAnswer(view.answer)}</p>
        <div className="asking">
          <p>The red one is you. {touch ? 'Drag to walk, tap to make them jump.' : 'Click anywhere to make them jump.'}</p>
          <div className="picks">
            {HOME_QUESTIONS.map(([key, question]) => <button key={key} className="pill" aria-pressed={view.answer === key} onClick={() => stage?.visitor.ask(key)}>{question}</button>)}
          </div>
        </div>
      </div>
    </Scene>
  )
}

function guessTitle({ verdict, picks }: View, fresh: boolean) {
  if (!verdict || !picks.length) return 'Left or right?'
  if (!fresh) return verdict.right ? 'Try to fool them.' : 'Do that again.'
  return verdict.right ? `${verdict.percent}% saw that coming.` : `Only ${verdict.percent}% saw that coming.`
}

function Guess({ stage, view, onOpen }: Props) {
  const [fresh, setFresh] = useState(false)
  const { verdict, right } = view
  useEffect(() => {
    if (!verdict) return
    setFresh(true)
    const timer = window.setTimeout(() => setFresh(false), 2600)
    return () => window.clearTimeout(timer)
  }, [verdict])
  return (
    <Scene index={SCENE.guess} view={view}>
      <h2>{guessTitle(view, fresh)}</h2>
      <p className="note" role="status">{guessNote(view)}</p>
      <div className="sides">
        <Floor scene={SCENE.guess} />
        <button onClick={() => stage?.visitor.pick(0)}><b>Left</b> <span aria-hidden="true">{100 - right}%</span></button>
        <button onClick={() => stage?.visitor.pick(1)}><b>Right</b> <span aria-hidden="true">{right}%</span></button>
      </div>
      <About index={0} onOpen={onOpen} />
    </Scene>
  )
}

function Facts({ view, onOpen }: Props) {
  return (
    <Scene index={SCENE.facts} view={view}>
      <h2>Here’s what I know about you.</h2>
      <p className="note">None of this leaves your browser.</p>
      <Floor scene={SCENE.facts} />
      <ul className="facts">
        {Array.from({ length: 6 }, (_, i) => <li key={i} data-ring><b>{view.facts[i]?.[0]}</b>{view.facts[i]?.[1]}</li>)}
      </ul>
      <About index={1} onOpen={onOpen} />
    </Scene>
  )
}

function Reading({ stage, view, onOpen }: Props) {
  const { round, reading } = view
  const glyph = GLYPHS[round]
  const title = reading ? `${reading}. Got it.` : glyph ? glyph.question : 'That’s how it learns.'
  return (
    <Scene index={SCENE.glyph} view={view}>
      <h2 aria-live="polite">{title}</h2>
      <Floor scene={SCENE.glyph} />
      <div className="picks middle big">
        {glyph && glyph.options.map(option => <button key={option} className="pill" disabled={reading !== null} onClick={() => stage?.visitor.read(option)}>{option}</button>)}
      </div>
      <About index={2} onOpen={onOpen} />
    </Scene>
  )
}

function Query({ stage, view, onOpen }: Props) {
  const [result, setResult] = useState<Result | null>(null)
  const ask = (run: () => Result) => {
    const next = run()
    setResult(next)
    stage?.visitor.query(next.crowd)
  }
  return (
    <Scene index={SCENE.query} view={view}>
      <h2>{result?.heading ?? 'Ask about my work.'}</h2>
      <p className="note result" aria-live="polite">{result && <>{result.detail}<code>{result.sql}</code></>}</p>
      <Floor scene={SCENE.query} />
      <div className="picks middle">
        {QUERIES.map(({ question, run }) => <button key={question} className="pill" onClick={() => ask(run)}>{question}</button>)}
      </div>
      <About index={3} onOpen={onOpen} />
    </Scene>
  )
}

function Calm({ stage, view, onOpen }: Props) {
  return (
    <Scene index={SCENE.calm} view={view}>
      <h2>{view.calm > .96 ? 'Much better.' : 'Drag it back to calm.'}</h2>
      <Floor scene={SCENE.calm} />
      <label className="dial">
        <span>Template</span>
        <input type="range" min="0" max="1" step=".01" value={view.calm} aria-label="From template to calm" onChange={event => stage?.calm(event.target.valueAsNumber)} />
        <span>Calm</span>
      </label>
      <About index={4} onOpen={onOpen} />
    </Scene>
  )
}

function Log({ stage, view, onOpen }: Props) {
  const { recovered, picks, read } = view
  const kept = [picks.length && `${picks.length} ${picks.length === 1 ? 'choice' : 'choices'}`, read && `${read} ${read === 1 ? 'answer' : 'answers'}`].filter(Boolean).join(' and ')
  return (
    <Scene index={SCENE.log} view={view}>
      <h2>{recovered ? 'Nothing was lost.' : 'Please don’t pull the plug.'}</h2>
      <p className="note" role="status">{recovered && (kept ? `The page crashed, reloaded and still had your ${kept}.` : 'The page crashed, reloaded and picked up where you left it.')}</p>
      <Floor scene={SCENE.log} />
      <button className="plug" data-plug aria-label="Pull the plug" onClick={() => stage?.outage.pull()} />
      <About index={5} onOpen={onOpen} />
    </Scene>
  )
}

function End({ view, onOpen }: Props) {
  return (
    <Scene index={SCENE.end} view={view}>
      <h2>Enough about you. I’m Tilak.</h2>
      <p className="note">{farewell(view)}</p>
      <Floor scene={SCENE.end} />
      <div className="foot">
        <p className="about">Got a question that won’t leave you alone? Send it to me.</p>
        <div className="picks">
          {LINKS.map(({ label, href }) => <a key={href} href={href} target="_blank" rel="noreferrer">{label}</a>)}
          <button className="pill" onClick={() => onOpen(CONTACT_STORY)}>Write to me</button>
        </div>
      </div>
    </Scene>
  )
}

export function Scenes(props: Props) {
  return <><Home {...props} /><Guess {...props} /><Facts {...props} /><Reading {...props} /><Query {...props} /><Calm {...props} /><Log {...props} /><End {...props} /></>
}
