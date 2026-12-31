import { useEffect, useRef, useState } from 'react'

type Widget = {
  render: (
    element: HTMLElement,
    options: {
      sitekey: string
      action: string
      size: 'compact'
      theme: 'auto'
      callback: (token: string) => void
      'expired-callback': () => void
      'error-callback': () => void
      'timeout-callback': () => void
      'unsupported-callback': () => void
      'response-field': false
    },
  ) => string
  remove: (id: string) => void
}

let loading: Promise<Widget> | undefined

function loadWidget() {
  const host = window as Window & { turnstile?: Widget }
  if (host.turnstile) return Promise.resolve(host.turnstile)
  if (!loading) {
    loading = new Promise<Widget>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
      script.async = true
      const fail = () => {
        window.clearTimeout(timer)
        script.remove()
        reject(new Error('Verification unavailable'))
      }
      const timer = window.setTimeout(fail, 15000)
      script.onload = () => {
        window.clearTimeout(timer)
        if (host.turnstile) resolve(host.turnstile)
        else fail()
      }
      script.onerror = fail
      document.head.append(script)
    }).catch((error) => {
      loading = undefined
      throw error
    })
  }
  return loading
}

export function EmailVerification({
  sitekey,
  onToken,
  busy,
  action = 'email_login',
}: {
  action?: 'email_login' | 'feedback'
  sitekey: string
  onToken: (token: string) => void
  busy: boolean
}) {
  const container = useRef<HTMLDivElement>(null)
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let active = true
    let widget: Widget | undefined
    let id: string | undefined
    const invalid = () => {
      if (active) onToken('')
    }
    const fail = () => {
      if (active) {
        onToken('')
        setFailed(true)
      }
    }
    void loadWidget()
      .then((loaded) => {
        if (!active || !container.current) return
        widget = loaded
        id = widget.render(container.current, {
          sitekey,
          action,
          size: 'compact',
          theme: 'auto',
          'response-field': false,
          callback: (token) => {
            if (active) {
              onToken(token)
              setFailed(false)
            }
          },
          'expired-callback': invalid,
          'error-callback': fail,
          'timeout-callback': fail,
          'unsupported-callback': fail,
        })
      })
      .catch(fail)
    return () => {
      active = false
      if (id !== undefined) widget?.remove(id)
    }
  }, [sitekey, onToken, attempt, action])

  return (
    <div className="email-verification">
      <div ref={container} aria-label="Human verification" />
      {failed && (
        <>
          <p role="alert" className="error">
            Verification unavailable.{' '}
            {action === 'feedback' ? 'Please retry.' : 'Try again or use Google or GitHub.'}
          </p>
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              onToken('')
              setFailed(false)
              setAttempt((value) => value + 1)
            }}
          >
            Retry verification
          </button>
        </>
      )}
    </div>
  )
}
