import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, Mail, Monitor, X } from 'lucide-react'
import * as Dialog from '@radix-ui/react-dialog'
import { MotionConfig } from 'motion/react'
import { pageLabel, type LandingProps, type Page } from '../contract'
import { Brand } from './Primitives'
import { modules, suggest } from '../model'
import { ThemeSwitch } from './theme'
import {
  appleEnabled,
  browserOption,
  device,
  emailEnabled,
  googleEnabled,
  requestEmailLink,
} from '../api'
import { EmailVerification } from './EmailVerification'
import { ModuleExplorer, moduleAnchor } from './ModuleExplorer'
import { Orb } from './Orb'
import { WeekSample } from './WeekSample'
import { useJourney } from './journey'
import './landing.css'

const turnstileSiteKey = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
const github = import.meta.env.VITE_ENABLE_GITHUB === 'true'
const stories: { title: string; example: string; steps: [Page, string][] }[] = [
  {
    title: 'A film you want to watch',
    example: 'Watch the movie my sister recommended',
    steps: [
      ['Inbox', 'Capture a title'],
      ['Inbox', 'Save the reason'],
      ['Entertainment', 'Find it later'],
    ],
  },
  {
    title: 'A wish worth saving for',
    example: 'Buy a rain jacket for the monsoon',
    steps: [
      ['Shopping', 'Save a wish'],
      ['Finance', 'Record the cost'],
      ['Wardrobe', 'Plan an outfit'],
    ],
  },
  {
    title: 'A plan for tomorrow',
    example: 'Remember to pack my gym shoes',
    steps: [
      ['Notes', 'Write a reminder'],
      ['Planner', 'Build a checklist'],
      ['Fitness', 'Log your workout'],
    ],
  },
]

function Connections() {
  const [index, select] = useState(0)
  const [drafts, change] = useState<Record<number, string>>({})
  const { title, example, steps } = stories[index]
  const input = drafts[index] ?? example
  const target = input.trim() ? modules[suggest(input)] : null
  const custom = input !== example
  const step = (delta: number) => {
    select((index + delta + stories.length) % stories.length)
  }
  return (
    <div id="connections">
      <section
        className="connections"
        aria-label="Connected workflows"
        onFocusCapture={(event) => {
          const anchor = event.currentTarget.parentElement
          if (anchor && anchor.getBoundingClientRect().top > 25) anchor.scrollIntoView()
        }}
      >
        <div className="story-copy">
          <span className="proof">Private workspace · 11 connected modules</span>
          <h2>
            Where did I <em>save that?</em>
          </h2>
          <p>
            That film recommendation is buried in a chat. Your packing list is in a different app. Put
            both in YourVerse and find them when you need them.
          </p>
          <p>Try typing a thought. YourVerse suggests where to put it.</p>
          <p>This preview stays in your browser and clears on reload.</p>
        </div>
        <div className="story-stack" data-story={index}>
          <div className="story-preview">
            <div className="story-controls">
              <button className="icon-btn" aria-label="Previous workflow" onClick={() => step(-1)}>
                <ArrowLeft size={18} />
              </button>
              <h3 aria-live="polite">
                <span key={index}>{custom ? 'Your own idea' : title}</span>
              </h3>
              <button className="icon-btn" aria-label="Next workflow" onClick={() => step(1)}>
                <ArrowRight size={18} />
              </button>
            </div>
            <div className="between">
              <label htmlFor="capture-example">Example capture</label>
              <button
                className="restore-example"
                disabled={!custom}
                onClick={() => change({ ...drafts, [index]: example })}
              >
                Reset
              </button>
            </div>
            <textarea
              id="capture-example"
              value={input}
              maxLength={240}
              rows={3}
              autoComplete="off"
              spellCheck={false}
              onChange={(event) => change({ ...drafts, [index]: event.target.value })}
            />
            <p aria-live="polite" aria-atomic="true">
              {target ? (
                <>
                  Suggested module <Link to={'#' + moduleAnchor(target)}>{pageLabel(target)}</Link>
                </>
              ) : (
                'Enter a thought to see a suggestion.'
              )}
            </p>
            {custom ? (
              <div className="story-steps">
                <a href="#modules">Explore all modules</a>
              </div>
            ) : (
              <ol aria-label="Steps for this example" className="story-steps">
                {steps.map(([page, action]) => (
                  <li key={action}>
                    <Link to={'#' + moduleAnchor(page)}>{action}</Link>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}

function Guide({ start }: { start: () => void }) {
  return (
    <>
      <WeekSample />
      <section id="faq" className="faq" aria-labelledby="questions">
        <h2 id="questions">Questions</h2>
        <div>
          <details>
            <summary>Can I try it without signing in?</summary>
            <p>
              Yes. Try the sample on this page. To save your own plans without an account, choose
              “Use this browser” on the public site. Export your entries before changing devices.
            </p>
          </details>
          <details>
            <summary>Where are my entries stored?</summary>
            <p>
              Browser entries stay in this browser profile at this web address. Clearing site data can
              erase them. Cloud accounts use separate private storage.
            </p>
          </details>
          <details>
            <summary>Do I need every module?</summary>
            <p>
              No. Hide the optional modules you don’t use in Settings. You can bring them back later.
              {' '}<a href="/weekly-planner">See a weekly planning example</a>.
            </p>
          </details>
          <details>
            <summary>Can I take my data with me?</summary>
            <p>
              Yes. Open Settings to export your records. Save a copy before clearing browser data or
              switching devices.
            </p>
          </details>
        </div>
        <div className="planning-guides">
          <h3>Planning guides</h3>
          <ul>
            <li><a href="/weekly-planner">Weekly planning guide</a></li>
            <li><a href="/calendar-planner">Calendar planner</a></li>
            <li><a href="/notes-organizer">Notes organizer</a></li>
            <li><a href="/workout-log">Workout log</a></li>
            <li><a href="/meal-log">Meal log</a></li>
            <li><a href="/expense-tracker">Expense tracker</a></li>
            <li><a href="/planner-without-account">Planner without an account</a></li>
          </ul>
        </div>
      </section>
      <section className="closing">
        <h2>What will you save first?</h2>
        <button className="primary" onClick={start}>
          Open YourVerse <ArrowRight size={18} aria-hidden="true" />
        </button>
      </section>
    </>
  )
}

function EmailSignIn({ busy, pending }: { busy: boolean; pending: (value: boolean) => void }) {
  const [step, setStep] = useState<'closed' | 'form' | 'sent' | 'failed'>('closed')
  const [captchaToken, setCaptchaToken] = useState('')
  const [captchaAttempt, setCaptchaAttempt] = useState(0)
  if (step === 'closed')
    return (
      <button className="auth-provider" disabled={busy} onClick={() => setStep('form')}>
        <Mail size={20} aria-hidden="true" />
        <span>Continue with email</span>
      </button>
    )
  if (step === 'sent')
    return (
      <>
        <p role="status">
          If your account is eligible, open the link in this browser to sign in. Check spam if it doesn’t
          arrive.
        </p>
        <button disabled={busy} onClick={() => setStep('form')}>
          Try another email
        </button>
      </>
    )
  return (
    <form
      className="stack"
      onSubmit={async (event) => {
        event.preventDefault()
        if (busy || (turnstileSiteKey && !captchaToken)) return
        const address = String(new FormData(event.currentTarget).get('email')).trim()
        pending(true)
        setStep('form')
        try {
          await requestEmailLink(address, captchaToken || undefined)
          setStep('sent')
        } catch {
          setStep('failed')
        } finally {
          setCaptchaToken('')
          setCaptchaAttempt((value) => value + 1)
          pending(false)
        }
      }}
    >
      <label>
        Account email
        <input name="email" type="email" autoComplete="email" required maxLength={254} disabled={busy} />
      </label>
      <small className="muted">Use the email on your existing YourVerse account.</small>
      {step === 'failed' && (
        <p role="alert" className="error">
          Couldn’t request a link. Try again later or use GitHub.
        </p>
      )}
      {turnstileSiteKey && (
        <EmailVerification key={captchaAttempt} sitekey={turnstileSiteKey} onToken={setCaptchaToken} busy={busy} />
      )}
      <button type="submit" disabled={busy || Boolean(turnstileSiteKey && !captchaToken)}>
        {busy ? 'Requesting link…' : 'Email me a sign-in link'}
      </button>
    </form>
  )
}

export function Landing(props: LandingProps) {
  const { onAuth, local, error, legal, reduced } = props
  const [sending, setSending] = useState(false)
  const busy = props.busy || sending
  const [mode, setMode] = useState<'login' | 'signup' | 'browser' | null>(props.error ? 'login' : null)
  const browser = device || mode === 'browser'
  // The sticky zoom can cover the sign-in button during a native touch scroll.
  const quiet =
    reduced || document.documentElement.dataset.motion === 'subtle' || matchMedia('(any-pointer: coarse)').matches
  useJourney(quiet, mode !== null)
  useEffect(() => {
    if (!browserOption || device || local || location.origin !== import.meta.env.VITE_SITE_URL ||
        location.pathname !== '/' || location.search || location.hash ||
        document.getElementById('public-traffic')) return
    const script = document.createElement('script')
    script.id = 'public-traffic'
    script.src = '/traffic.js'
    script.async = true
    document.head.append(script)
  }, [local])
  const opener = useRef<HTMLElement | null>(null)
  const login = mode === 'login'
  const open = (next: 'login' | 'signup' | 'browser') => {
    opener.current = document.activeElement as HTMLElement | null
    setMode(next)
  }
  const policyLink = (name: 'Privacy' | 'Terms') =>
    import.meta.env.PROD && import.meta.env.VITE_SITE_URL ? (
      <a href={name === 'Privacy' ? '/privacy.html' : '/terms.html'}>{name}</a>
    ) : (
      <button className="ghost" onClick={() => legal(name)}>
        {name}
      </button>
    )
  return (
    <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>
      <div className="landing" id="overview" data-quiet={quiet}>
        <a href="#intro" className="skip">
          Skip to content
        </a>
        <header className="landing-nav">
          <a href="#overview" aria-label="YourVerse home">
            <Brand />
          </a>
          <nav aria-label="Main">
            <a href="#connections">How it works</a>
            <a href="#modules">Modules</a>
            <a href="#faq">FAQ</a>
            {policyLink('Privacy')}
          </nav>
          <div className="entry-actions">
            <ThemeSwitch {...props} labelled />
            <button className="sign-in" onClick={() => open('login')}>
              {device ? 'Open' : 'Sign in'}
            </button>
          </div>
        </header>
        <main id="intro">
          <div className="journey">
            <div className="hero">
              <Orb reduced={reduced} quiet={quiet} />
              <div className="hero-copy">
                <h2>Your day, in one place.</h2>
                <p>A daily planner app for tasks, calendar events and notes.</p>
                <div className="callouts">
                  <button className="primary" onClick={() => open('signup')}>
                    Get started <ArrowRight size={18} aria-hidden="true" />
                  </button>
                  {browserOption && !local && !device ? (
                    <button className="browser-entry" onClick={() => open('browser')}>
                      Use this browser
                    </button>
                  ) : (
                    <a href="#modules">Explore modules</a>
                  )}
                </div>
              </div>
            </div>
            <Connections />
          </div>
          <ModuleExplorer />
          <Guide start={() => open('signup')} />
        </main>
        <footer className="between">
          <Brand />
          <div className="row">
            {policyLink('Privacy')}
            {policyLink('Terms')}
          </div>
        </footer>
        <Dialog.Root
          open={!!mode}
          onOpenChange={(visible) => {
            if (!visible) setMode(null)
          }}
        >
          <Dialog.Portal>
            <Dialog.Overlay className="overlay" />
            <Dialog.Content
              className="dialog auth-panel"
              onCloseAutoFocus={(event) => {
                event.preventDefault()
                opener.current?.focus()
              }}
            >
              <div className="between">
                <Brand />
                <Dialog.Close className="icon-btn" aria-label="Close">
                  <X />
                </Dialog.Close>
              </div>
              <Dialog.Title>
                {browser ? 'Your browser workspace' : login ? 'Welcome back' : 'Create your workspace'}
              </Dialog.Title>
              <Dialog.Description className="muted">
                {browser
                  ? 'This edition saves records and photos in this browser only. Anyone using this browser profile can open them. Use a personal device and export a backup before clearing site data. Browser entries stay separate from cloud accounts.'
                  : local
                    ? 'Development server. Use a test email and a unique password.'
                    : login && (googleEnabled || appleEnabled)
                      ? 'Use the same email address you use for YourVerse.'
                      : github
                        ? 'YourVerse is in limited beta. Continue with your cloud account.'
                        : 'Hosted registration is closed.'}
              </Dialog.Description>
              {browser ? (
                <button
                  className="primary"
                  disabled={busy}
                  onClick={() => void onAuth(device ? 'login' : 'browser')}
                >
                  Use this browser
                </button>
              ) : local ? (
                <form
                  className="stack"
                  onSubmit={(e) => {
                    e.preventDefault()
                    const data = new FormData(e.currentTarget)
                    if (mode && !busy)
                      void onAuth(mode, String(data.get('email')).trim(), String(data.get('password')))
                  }}
                >
                  <label>
                    Email
                    <input type="email" autoComplete="email" name="email" maxLength={254} required />
                  </label>
                  <label>
                    Password
                    <input
                      type="password"
                      name="password"
                      autoComplete={login ? 'current-password' : 'new-password'}
                      minLength={12}
                      maxLength={128}
                      required
                      aria-describedby="password-hint"
                    />
                  </label>
                  <small id="password-hint" className="muted">
                    Use 12 to 128 characters.
                  </small>
                  <button type="submit" className="primary" disabled={busy}>
                    {login ? 'Sign in' : 'Create account'} <ArrowRight size={17} />
                  </button>
                  <button
                    type="button"
                    className="ghost"
                    onClick={() => setMode(login ? 'signup' : 'login')}
                  >
                    {login ? 'Create an account' : 'Already registered? Sign in'}
                  </button>
                </form>
              ) : (
                <div className="stack">
                  {github && (
                    <button className="auth-provider auth-brand" disabled={busy} onClick={() => void onAuth('github')}>
                      <img src="/design/github-mark.svg" width={20} height={20} alt="" aria-hidden="true" />
                      <span>Continue with GitHub</span>
                    </button>
                  )}
                  {login && googleEnabled && (
                    <button className="auth-provider auth-brand auth-google" disabled={busy} onClick={() => void onAuth('google')}>
                      <img src="/design/google-g.png" width={18} height={18} alt="" aria-hidden="true" />
                      <span>Continue with Google</span>
                    </button>
                  )}
                  {login && appleEnabled && (
                    <>
                      <button disabled={busy} onClick={() => void onAuth('apple')}>
                        Sign in with Apple
                      </button>
                      <small className="muted">
                        Choose Share My Email with Apple so we can match your existing account.
                      </small>
                    </>
                  )}
                  {login && emailEnabled && <EmailSignIn busy={busy} pending={setSending} />}
                  {!login && github && import.meta.env.PROD && import.meta.env.VITE_SITE_URL && (
                    <small className="muted">
                      The beta is for adults 18 and older. Review the {policyLink('Terms')} and{' '}
                      {policyLink('Privacy')} policy before creating an account.
                    </small>
                  )}
                  {browserOption && (
                    <>
                      <hr />
                      <small className="muted">
                        Keep your entries on this device instead. Anyone using this browser profile can
                        access them. Browser entries stay separate from your cloud account.
                      </small>
                      <button className="auth-provider" disabled={busy} onClick={() => void onAuth('browser')}>
                        <Monitor size={20} aria-hidden="true" />
                        <span>Use this browser</span>
                      </button>
                    </>
                  )}
                </div>
              )}
              {error && (
                <p className="error" role="alert">
                  {error}
                </p>
              )}
            </Dialog.Content>
          </Dialog.Portal>
        </Dialog.Root>
      </div>
    </MotionConfig>
  )
}
