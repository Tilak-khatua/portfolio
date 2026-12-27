import { useCallback, useEffect, useState } from 'react'
import { CONTACT_STORY } from '../../crowd/config'
import { projects } from '../../data/projects'

const PROJECT = '#/project/'
const CONTACT = '#contact'

function read(): number {
  const { hash } = window.location
  if (hash === CONTACT) return CONTACT_STORY
  return hash.startsWith(PROJECT) ? projects.findIndex(({ slug }) => slug === hash.slice(PROJECT.length)) : -1
}

const isOurs = (state: unknown) => typeof state === 'object' && state !== null && 'opened' in state

/** Which story the address bar points at, or -1. The Back button and gesture close a story. */
export function useRoute() {
  const [story, setStory] = useState(read)

  useEffect(() => {
    const update = () => setStory(read())
    window.addEventListener('popstate', update)
    return () => window.removeEventListener('popstate', update)
  }, [])

  const open = useCallback((next: number) => {
    history.pushState({ opened: true }, '', next === CONTACT_STORY ? CONTACT : PROJECT + projects[next].slug)
    setStory(next)
  }, [])

  const close = useCallback(() => {
    if (isOurs(history.state)) { history.back(); return }
    history.replaceState(null, '', window.location.pathname + window.location.search)
    setStory(-1)
  }, [])

  return { story, open, close }
}
