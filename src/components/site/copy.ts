import { indiaTime } from '../../crowd/script'
import type { HomeAnswer, View } from '../../crowd/store'
import { projects } from '../../data/projects'

export const INTRO = 'I build tools for questions that won’t leave me alone.'

export const LINKS = [
  { label: 'GitHub', href: 'https://github.com/Tilak-khatua' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/tilak-kumar-khatua-2b966437a' },
] as const

/** One line about each project, in the order of the project list. */
export const LINES: readonly string[] = [
  'A model of the voters of Mumbai and Delhi. Ask it a what-if and it answers like an electorate.',
  'One scan checks an address, domain, email or file with 10+ security services, then draws how it all connects.',
  'For machine learning models that know when to ask a human, and learn from the answer.',
  'Type a question in plain English. Get a checked database query, and the answer.',
  'A brand site for a boutique firm that didn’t want to look like every other brand site.',
  'A tiny storage log, written from scratch to understand how data outlives a crash.',
]

export const list = (items: readonly string[]) =>
  items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`

export const HOME_QUESTIONS: readonly (readonly [HomeAnswer, string])[] = [
  ['who', 'Who are you?'], ['what', 'What do you build?'], ['time', 'Are you awake?'], ['dance', 'Can they dance?'],
]

export function homeAnswer(answer: HomeAnswer | null) {
  if (answer === 'who') return 'I’m Tilak. I turn “I wonder how that works” into a project. Usually one with a suspicious number of moving parts.'
  if (answer === 'what') return 'Design, machine learning and systems. The interesting part is where they overlap.'
  if (answer === 'dance') return 'They can. They needed someone to ask.'
  if (answer !== 'time') return INTRO
  const hour = Number(indiaTime().slice(0, 2))
  if (hour < 7) return 'It’s this time where I am, so probably not. Leave a question anyway.'
  if (hour >= 23) return 'It’s this time where I am. Probably still building something.'
  return 'It’s this time where I am, so yes. Say hello.'
}

export interface Result { heading: string; detail: string; sql: string; crowd: string }

const COUNTS = ['None.', 'One project.', 'Two projects.', 'Three projects.', 'Four projects.', 'Five projects.', 'All six.']
const named = (titles: readonly string[], sql: string): Result => ({ heading: COUNTS[titles.length], detail: `${list(titles)}.`, sql, crowd: String(titles.length) })

function busiestYear(): Result {
  const years = new Map<string, number>()
  projects.forEach(({ year }) => years.set(year, (years.get(year) ?? 0) + 1))
  const [year, count] = [...years].reduce((most, next) => next[1] > most[1] ? next : most)
  return { heading: `${year}.`, detail: `${count} projects that year.`, sql: 'select year from projects group by year order by count(*) desc limit 1', crowd: year }
}

/** Questions about the work, answered from the real project list. */
export const QUERIES: readonly { question: string; run: () => Result }[] = [
  { question: 'What did you build in 2026?', run: () => named(projects.filter(p => p.year === '2026').map(p => p.title), 'select title from projects where year = 2026') },
  { question: 'How many use Python?', run: () => named(projects.filter(p => p.stack.includes('Python')).map(p => p.title), 'select title from projects where \'Python\' = any(stack)') },
  { question: 'Which year was busiest?', run: busiestYear },
]

const times = (count: number) => count === 1 ? 'once' : count === 2 ? 'twice' : `${count} times`

export function guessNote({ picks, hits }: View) {
  if (!picks.length) return 'They’re already guessing.'
  return `They’ve called it ${hits ? times(hits) : 'zero times'} out of ${picks.length}.`
}

/** What you did here, as the site remembers it. */
export function farewell({ picks, hits, read, pulled }: View) {
  const lines: string[] = []
  if (picks.length) {
    const caught = hits === picks.length ? (hits === 1 ? 'it' : 'every one') : hits || 'none'
    lines.push(`You chose ${times(picks.length)}, and they saw ${caught} coming.`)
  }
  if (read) lines.push(`You helped me read ${read === 1 ? 'one thing' : `${read} things`} I couldn’t.`)
  if (pulled) lines.push(lines.length ? 'And you pulled the plug, after I asked nicely.' : 'You pulled the plug, after I asked nicely.')
  return lines.join(' ') || 'You kept to yourself. I respect that.'
}
