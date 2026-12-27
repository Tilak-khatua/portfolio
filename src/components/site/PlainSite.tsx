import { STORIES } from '../../crowd/stories'
import { projects } from '../../data/projects'
import { ContactForm } from './ContactForm'
import { INTRO, LINES, LINKS, list } from './copy'

/** The same site as words alone, for browsers that can't draw the crowd. */
export function PlainSite() {
  return (
    <main className="plain">
      <h1>Tilak Khatua</h1>
      <p className="intro">{INTRO}</p>
      <p>There is usually a crowd here, but this browser can’t draw it. Here’s everything they would have told you.</p>
      {projects.map(({ slug, title, year, stack, links }, i) => (
        <article key={slug}>
          <h2>{title} {year}</h2>
          <p>{LINES[i]}</p>
          {STORIES[i].map(beat => <p key={beat.title}><b>{beat.title}</b> {beat.detail}</p>)}
          <p>Built with {list(stack)}.</p>
          {links?.map(({ href }) => <a key={href} href={href}>See the code</a>)}
        </article>
      ))}
      <h2>Write to me</h2>
      <ContactForm />
      <p>{LINKS.map(({ label, href }) => <a key={href} href={href}>{label}</a>)}</p>
    </main>
  )
}
