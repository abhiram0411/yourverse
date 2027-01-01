import { useState } from 'react'
import { EmailVerification } from '../design/EmailVerification'

const endpoint = 'https://yourverse-feedback.abhiramdasari-0411.workers.dev/feedback'
const sitekey = '0x4AAAAAAHLCMrHImC8qhUyd'

export function Feedback({ displayName }: { displayName: string }) {
  const [draft, setDraft] = useState('')
  const [token, setToken] = useState('')
  const [requestId, setRequestId] = useState(() => crypto.randomUUID())
  const [attempt, setAttempt] = useState(0)
  const [sending, setSending] = useState(false)
  const [status, setStatus] = useState('')

  async function send() {
    if (!draft.trim() || !token || sending) return
    setSending(true)
    setStatus('')
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'omit',
        redirect: 'error',
        body: JSON.stringify({ id: requestId, displayName, message: draft.trim(), token }),
        signal: AbortSignal.timeout(15000),
      })
      if (response.status === 202) {
        setDraft('')
        setStatus('Thanks! Your feedback was saved.')
      } else if (response.status === 429) {
        setStatus('The feedback limit has been reached. Please try again later.')
      } else {
        setStatus('Could not send. Check verification and try again.')
      }
    } catch {
      setStatus('Delivery is unconfirmed. Check your connection and try again.')
    } finally {
      setToken('')
      setAttempt((value) => value + 1)
      setSending(false)
    }
  }

  return (
    <form
      className="card stack"
      onSubmit={(event) => {
        event.preventDefault()
        void send()
      }}
    >
      <h2>Feedback</h2>
      <label>
        What could we improve?
        <textarea
          rows={4}
          maxLength={1500}
          required
          value={draft}
          disabled={sending}
          placeholder="Share an idea or report a problem"
          onChange={(event) => {
            setDraft(event.target.value)
            setRequestId(crypto.randomUUID())
            if (!event.target.value.trim()) setToken('')
            setStatus('')
          }}
        />
      </label>
      <small>
        Your message and display name (<strong>{displayName}</strong>) go to the owner's private panel
        and email. Leave out sensitive details. Cloudflare checks for spam.
      </small>
      {draft.trim() && (
        <EmailVerification
          action="feedback"
          key={attempt}
          sitekey={sitekey}
          onToken={setToken}
          busy={sending}
        />
      )}
      <button className="primary" type="submit" disabled={sending || !token || !draft.trim()}>
        {sending ? 'Sending…' : 'Send feedback'}
      </button>
      {status && <p role="status">{status}</p>}
    </form>
  )
}
