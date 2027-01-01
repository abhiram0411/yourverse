# YourVerse feedback

[Open the private inbox](https://yourverse-feedback.abhiramdasari-0411.workers.dev/admin) using the owner’s Cloudflare account. The panel lists the newest messages first, shows email handoff status and links to earlier messages. Cloudflare Email Service activity shows final delivery. An accepted email may still be filtered by the receiving mailbox.

## Live configuration

The separate `yourverse-feedback` Worker serves the inbox and the submission endpoint. Disable Worker previews. Keep the Access application on the exact Worker hostname and `/admin` path with one owner email, a one-hour session and no bypass policy. The Worker checks the application audience and owner address. When a signed assertion is used, it also validates the issuer, signature and expiration. Missing configuration denies access. The Worker only serves the inbox at the exact path. It never sends feedback records to the public app.

- `DB` binds the separate YourVerse feedback D1 database. Use `schema.sql` only for initial provisioning.
- `ISSUER` is the Cloudflare Access team origin. `AUDIENCE` is the application audience tag. `ADMIN_EMAIL` holds the owner’s Cloudflare login in a Worker secret. This must match the Access policy.
- `TURNSTILE_SECRET` is a Worker secret for the dedicated YourVerse feedback widget. Its public site key is in the feedback form. Keep the sign-in widget separate.
- `LIMIT` allows four attempts per minute per connecting IP at the Cloudflare location. The insert caps new messages at 50 per rolling 24 hours across the inbox.
- `EMAIL` is the Cloudflare Email Service binding restricted to the verified recipient in `RECIPIENT`. Receiving email grants no admin privileges. The sender is `yourverse@notifications.abhiramdasari.tech`.
- A five-minute cron retries queued messages after ten minutes, up to three attempts total. Delivery failures leave the original message in D1. Use the message number to correlate an inbox entry with email activity.

## Verification

Run `npm test -- tests/feedback.test.mjs` for local database, mail, retry and Access checks. Run the browser suite for the form and navigation. These tests use disposable records and simulated external responses.

Before a release confirm that opening the admin URL without a session leads to Cloudflare Access, that the intended owner can open the inbox, and that Worker previews remain off. New submissions are accepted only from the production YourVerse site with the correct Turnstile action. Never send test email from automated tests or put Cloudflare secrets into Vite.

## Profile names and admin access

For an existing database without `display_name`, apply `add-display-name.sql` once before updating the Worker. New databases use only `schema.sql`. Previously received messages retain their original data and show “Name unavailable”. The sender sees which profile name will accompany the message. Treat all display names as self-reported. They grant no permissions and are never used in mail headers or delivery addresses.

The Worker prefers the identity verified by Cloudflare Access for this specific application audience. Requests without a native Access identity must carry a valid signed Access assertion. A failure to authenticate never returns a message. If Access accepts the sign-in but the panel cannot open, retry from the canonical /admin link, use the Access sign-out link to clear a stale session and check the application audience and owner binding. The /admin/ alias redirects to /admin.
