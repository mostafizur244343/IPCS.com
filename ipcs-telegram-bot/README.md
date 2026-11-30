# IPCS Telegram Bot — inline mode

Small backend for **@IPCSPharmaCareBot** so the IPCS app works like an
inbox app (Telvia-style): in **any** Telegram chat, type
`@IPCSPharmaCareBot` and a card appears with an **"Open IPCS PharmaCare"**
button that opens the web app inside Telegram. The same card can be sent
to people, groups and channels.

- Web app: https://ipcs-com-lwmf.vercel.app
- Mini App link: https://t.me/IPCSPharmaCareBot/pharmacare
- Bot: @IPCSPharmaCareBot (created via BotFather; menu button +
  `/newapp` listing already done, short name `pharmacare`)

The IPCS web app itself is untouched — this service only answers
Telegram's inline queries. It does **not** touch the live IPCS API,
database or repo.

## How it works

- **Long polling** (`getUpdates`, 30 s timeout) — no webhook, so no
  public URL is needed for the bot itself.
- On an `inline_query`, it answers with two cards:
  1. **Open App** — message + `web_app` button (opens the IPCS app).
  2. **App Link** — message with the `t.me/IPCSPharmaCareBot/pharmacare`
     link (fallback for clients/channels where the button is not shown).
- On `/start` in a private chat, it sends a welcome message with an
  "Open" button and a "Share the app" button (`switch_inline_query`).
- A tiny HTTP server on `$PORT` answers `GET /health` — Render web
  services must bind a port, so polling and health live in one process.
- Zero dependencies — plain Node.js 18+ (`fetch` is built in).

## Files

| File | What it is |
|---|---|
| `src/server.js` | Entry point: env check → health server → polling loop |
| `src/config.js` | Reads env; `BOT_TOKEN` required, everything else has defaults |
| `src/bot.js` | Polling loop + update dispatcher |
| `src/telegram.js` | Minimal Bot API client (fetch is injectable for tests) |
| `src/inline.js` | Pure functions building the inline-query cards (no network) |
| `test/` | `node --test` suite — mocked fetch, no token/network needed |
| `Dockerfile` | Render free-tier image (`node:20-alpine`, non-root) |
| `render.yaml` | Render Blueprint (service `ipcs-telegram-bot`, free plan) |

## Run locally

```bash
cd ~/workspace/ipcs/ipcs-telegram-bot

# Without a token the service refuses to start, with a clear message:
node src/server.js
# → [ipcs-telegram-bot] BOT_TOKEN is not set. ...

# With a token (get it from BotFather → /mybots → API Token):
BOT_TOKEN=<token from BotFather> npm start
# → connected as @IPCSPharmaCareBot — inline mode ready
```

No `npm install` needed (zero dependencies). Tests:

```bash
npm test   # node --test test/*.test.js — 11 checks, mocked, no token needed
```

## Deploy to Render (free tier)

Do this **after** the bot token is available.

1. Put this folder in a GitHub repo (or use Render's "deploy from a
   public repo" / Blueprint flow) — e.g. a new repo `IPCS-Telegram-Bot`,
   or a subfolder of an existing repo.
2. Render dashboard → **New → Web Service** → connect the repo.
   - **Name:** `ipcs-telegram-bot`
   - **Environment:** Docker (uses the `Dockerfile` in this folder)
   - **Plan:** Free
   - **Health check path:** `/health`
   - Or use the Blueprint: **New → Blueprint**, point at the repo —
     `render.yaml` already defines all of the above.
3. In the service's **Environment** tab, add:
   - `BOT_TOKEN` = the token from BotFather (secret — never commit it)
   - `WEBAPP_URL` = `https://ipcs-com-lwmf.vercel.app` (already the default)
   - `BOT_USERNAME` = `IPCSPharmaCareBot` (already the default)
4. Deploy. The logs should show:
   `connected as @IPCSPharmaCareBot (...) — inline mode ready`
5. Note: Render's free tier spins the service down after ~15 min idle.
   The first inline query after a sleep takes ~30–50 s to wake up —
   same behaviour as the IPCS API on Render free tier.

## Enable inline mode in BotFather — /setinline

Do this in Telegram with **@BotFather** (browser task / the user's own
Telegram — the bot token is needed only by the service, not here).

1. Send `/setinline` to @BotFather.
2. Pick **@IPCSPharmaCareBot**.
3. When it asks for the placeholder text (shown greyed-out in the input
   box while typing the bot's name), send this:
   `Search IPCS PharmaCare — tap to open the app`
4. BotFather replies that inline mode is enabled.

Then verify: in **any** chat, type `@IPCSPharmaCareBot` — the
"IPCS PharmaCare — Open App" card should appear; tapping it sends the
card, and the button opens the app inside Telegram.

## Share button in the IPCS app

The Angular frontend has a **Share** button (next to the বাংলা/English
switcher in the dashboard header and on the login topbar). It only
appears when the app is open **inside Telegram**; tapping it calls
`Telegram.WebApp.switchInlineQuery('', ['users','groups','channels'])`,
which opens the chat picker so the app can be sent to any chat.
Component: `IPCS-AngularFrontend/src/app/shared/components/telegram-share/telegram-share.ts`.

## Still to do

1. **BOT_TOKEN** — user provides it (BotFather → /mybots → API Token).
   The token must go into Render's env vars, never into git/chat.
2. **Deploy** to Render (steps above) once the token is set.
3. **BotFather `/setinline`** (steps above) — inline mode is off until
   this is done, even with the service running.
4. **Live test** — type `@IPCSPharmaCareBot` in a chat, send the card,
   tap "Open IPCS PharmaCare", confirm the app opens.
