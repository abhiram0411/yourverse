import { useState, useEffect } from 'react'
import { device, local } from '../api'

export function PhonePush({ userId }: { userId?: string }) {
  const [publicKey, setKey] = useState('')
  const [subscribed, setSubscribed] = useState(false)
  const [busy, wait] = useState(false)
  const [status, report] = useState('')
  const available = !!(
    userId &&
    !device &&
    !local &&
    'serviceWorker' in navigator &&
    'PushManager' in window
  )
  useEffect(() => {
    if (!available) return
    let live = true
    void Promise.all([
      navigator.serviceWorker.ready.then((reg) => reg.pushManager.getSubscription()),
      import('../hosted').then((host) => host.phonePublicKey()),
    ])
      .then(async ([subscription, key]) => {
        const connected = subscription && (await (await import('../hosted')).phoneConnected(subscription))
        if (live) {
          setKey(key)
          setSubscribed(!!connected)
        }
      })
      .catch(() => {
        if (live) report('Check your browser’s notification settings.')
      })
    return () => {
      live = false
    }
  }, [available, userId])
  if (!available || !userId) return null
  if (!publicKey) return <small>{status || 'Checking background alerts…'}</small>
  async function change(owner: string, key: string) {
    wait(true)
    report('')
    try {
      const reg = await Promise.race([
        navigator.serviceWorker.ready,
        new Promise<never>((_, reject) => setTimeout(() => reject(Error()), 5000)),
      ])
      const host = await import('../hosted')
      if (subscribed) {
        await host.stopPush(owner)
        setSubscribed(false)
        report('Background alerts are off for this device.')
      } else {
        const bytes = Uint8Array.from(atob(key.replaceAll('-', '+').replaceAll('_', '/')), (c) =>
          c.charCodeAt(0),
        )
        // A browser subscription can survive a session expiring on a shared phone.
        // Never reuse an endpoint that belongs to a different account.
        const existing = await reg.pushManager.getSubscription()
        if (existing && !(await host.phoneConnected(existing))) await existing.unsubscribe()
        const sub = await reg.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: bytes,
        })
        try {
          await host.registerPush(owner, sub)
        } catch (err) {
          await sub.unsubscribe()
          throw err
        }
        setSubscribed(true)
        report('Device connected. Save with due reminders enabled to receive alerts.')
      }
    } catch {
      report('Could not change background alerts. Check permission and your connection, then try again.')
    } finally {
      wait(false)
    }
  }
  return (
    <div className="stack">
      <strong>When YourVerse is closed</strong>
      <small>
        Connect this device to receive generic reminders and rest alerts. Your browser’s push address and
        keys are stored privately until disconnected. Alerts may be delayed. Live timer updates require
        the app to keep running.
      </small>
      <button type="button" disabled={busy} onClick={() => void change(userId, publicKey)}>
        {subscribed ? 'Disconnect background alerts' : 'Connect background alerts'}
      </button>
      {status && <small role="status">{status}</small>}
    </div>
  )
}
