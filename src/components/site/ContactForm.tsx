import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { sendContactMessage } from '../../lib/sendContactMessage'

type Status = 'idle' | 'sending' | 'sent' | 'error'
type Field = 'name' | 'email' | 'message'

interface Props {
  onSent?: () => void
  onReset?: () => void
}

export function ContactForm({ onSent, onReset }: Props) {
  const id = useId()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<Status>('idle')
  const [error, setError] = useState('')
  const [invalidField, setInvalidField] = useState<Field | null>(null)
  const form = useRef<HTMLFormElement>(null)
  const honeypot = useRef<HTMLInputElement>(null)
  const nameInput = useRef<HTMLInputElement>(null)
  const confirmation = useRef<HTMLHeadingElement>(null)
  const busy = useRef(false)
  const mounted = useRef(true)
  const sending = status === 'sending'

  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  useEffect(() => {
    if (status === 'sent') confirmation.current?.focus({ preventScroll: true })
  }, [status])

  const send = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (busy.current || status === 'sent') return
    // Honeypot: real users never fill this hidden field. Silently accept bots
    // without relaying through EmailJS, so they don't retry.
    if (honeypot.current?.value) { setStatus('sent'); return }
    const values = { name: name.trim(), email: email.trim(), message: message.trim() }
    const emptyField = (Object.keys(values) as Field[]).find(field => !values[field])
    if (emptyField) {
      setStatus('error')
      setInvalidField(emptyField)
      setError('Please fill in your name, email, and message.')
      form.current?.querySelector<HTMLElement>(`[name="${emptyField}"]`)?.focus()
      return
    }
    busy.current = true
    setStatus('sending')
    setInvalidField(null)
    setError('')
    try {
      await sendContactMessage(values)
      if (mounted.current) { setStatus('sent'); onSent?.() }
    } catch {
      if (mounted.current) {
        setStatus('error')
        setError('That did not send. Try again, or email me directly at tilakkhatua01@gmail.com. Your message is still here.')
      }
    } finally {
      busy.current = false
    }
  }

  const reset = () => {
    setName(''); setEmail(''); setMessage('')
    setStatus('idle'); setError(''); setInvalidField(null)
    onReset?.()
    window.requestAnimationFrame(() => nameInput.current?.focus())
  }

  const clear = (field: Field) => { if (invalidField === field) setInvalidField(null) }
  const describe = (field: Field) => ({
    'aria-invalid': invalidField === field || undefined,
    'aria-describedby': invalidField === field ? `${id}-error` : undefined,
  })

  return <form className="letter" ref={form} onSubmit={send} aria-label="Write to Tilak" aria-busy={sending}>
    {status === 'sent' ? <>
      <h3 ref={confirmation} tabIndex={-1}>It’s on its way.</h3>
      <p>Thanks for writing. I’ll reply by email.</p>
      <button type="button" className="pill" onClick={reset}>Write another</button>
    </> : <>
      <div className="trap" aria-hidden="true">
        <label htmlFor={`${id}-company`}>Company (leave this empty)</label>
        <input ref={honeypot} id={`${id}-company`} name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <label htmlFor={`${id}-name`}>Your name</label>
      <input ref={nameInput} id={`${id}-name`} name="name" autoComplete="name" value={name} onChange={event => { setName(event.target.value); clear('name') }} required maxLength={120} disabled={sending} {...describe('name')} />
      <label htmlFor={`${id}-email`}>Your email, so I can reply</label>
      <input id={`${id}-email`} name="email" type="email" autoComplete="email" value={email} onChange={event => { setEmail(event.target.value); clear('email') }} required maxLength={254} disabled={sending} {...describe('email')} />
      <label htmlFor={`${id}-message`}>The question</label>
      <textarea id={`${id}-message`} name="message" rows={3} value={message} onChange={event => { setMessage(event.target.value); clear('message') }} required maxLength={5000} disabled={sending} {...describe('message')} />
      {error && <p className="problem" id={`${id}-error`} role="alert">{error}</p>}
      <button className="pill" type="submit" disabled={sending}>{sending ? 'Sending…' : 'Send it'}</button>
    </>}
  </form>
}
