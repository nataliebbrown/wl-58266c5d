# Rhythm reminders that arrive when the app is closed

**Status:** planned for launch. Not started.

## Where things are today

- On the clock (`/rhythm`), people set a time for each practice and can turn on "Remind me at these times".
- Reminders only run **while the app is open** (`src/components/rhythm/useRhythmReminders.ts`):
  - It checks every 30 seconds.
  - If someone is on the page, they get a quiet in-app note.
  - If the tab is in the background and they allowed notifications, they get a browser notification.
  - It skips practices already done today, and reminds once per practice per day.
- Times, the reminder setting and the activity log are saved **only in the browser** (localStorage). The server knows none of it.
- The app can't be installed: it has no web app manifest and no service worker.

## What "real" reminders need

| # | Piece | What it is |
|---|---|---|
| 1 | Installable app | A web app manifest (name, icons, theme colour) and a service worker. Required for iPhone: Apple only delivers web push to apps added to the Home Screen (iOS 16.4+). Android and desktop browsers don't need it. |
| 2 | Permission + subscription | When "Remind me" is turned on, the browser returns a push subscription (a private address for this device). Saved to a new `push_subscriptions` table, tied to the signed-in user. One person can have several devices. |
| 3 | Times on the server | Rhythm, times, reminder on/off and **time zone** sync to a `rhythm_settings` table. "Done today" also has to reach the server, so we don't remind someone who already prayed. This is the same work as journal sync, extended to the activity log. |
| 4 | Sender | A Supabase edge function `rhythm-reminders`, run every 5 minutes by `pg_cron`. It finds reminders due in each person's local time, skips practices already done, and sends a Web Push signed with VAPID keys. Expired subscriptions are removed. |
| 5 | Service worker | Shows the notification ("It's 8:00 pm: time for gratitude") and opens Home on tap. |
| 6 | Controls | Settings: reminders on/off, pause for a while, change times. Turning reminders off unsubscribes the device. |

## Depends on

1. **Sign-in turned back on.** Reminders belong to a person.
2. **Sync** of rhythm times and completed practices. This extends the planned journal sync.

## Keys (you set these; I don't handle them)

- VAPID public and private keys, generated once with `npx web-push generate-vapid-keys`.
- The private key goes in **Supabase Secrets**. The public key goes in the app's build settings, and it's safe to expose.

## Cost and limits

- **Cost:** web push is free (Apple, Google and Mozilla deliver it). The 5-minute job is a negligible load on Supabase.
- **Limits:**
  - iPhone needs the app added to the Home Screen.
  - People must say yes to permission.
  - Delivery can be a minute or so late.
  - Focus modes and system settings can hold notifications back.

## Not chosen

- **A third-party push service (OneSignal and similar):** faster to set up, but it shares people's data with another company.
- **A native App Store app for mobile:** a far bigger project. See `desktop-app-plan.md` for the desktop side.

## Order of work

1. Manifest, icons and service worker, so the app can be installed. This can be built now, before sign-in.
2. Quick fix now: hold an in-app reminder until the person comes back to the tab.
3. After sign-in and sync: the tables, saving subscriptions, the sender and cron, and Settings controls.
4. Test on iPhone (installed), Android Chrome, desktop Chrome and Safari.
