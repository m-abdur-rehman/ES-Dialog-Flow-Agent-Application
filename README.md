# Real-Time Chat with Dialogflow ES

A small full-stack demo: a **React** chat UI talks to a **Node.js** server over **WebSockets**; the server forwards each user message to **Google Dialogflow ES** and streams the reply back to the browser in real time.

---

## Project overview

| Piece | Role |
|--------|------|
| **Frontend** (`client/`) | Chat UI: message list, input, connection status, “assistant typing” while waiting for a reply. |
| **Backend** (`server/`) | **Express** (HTTP health check) + **`ws`** WebSocket server on path **`/ws`**. Validates JSON, calls Dialogflow, sends structured responses. |
| **Dialogflow ES** | NLU + fulfillment: the server uses `@google-cloud/dialogflow` to run `detectIntent` per message. |

There is no polling: the client and server communicate over a **persistent WebSocket** connection.

---

## Architecture

```
┌─────────────────┐     WebSocket (JSON)      ┌──────────────────────┐
│  React (Vite)   │ ◄──────────────────────► │  Node.js + Express   │
│  client/        │   ws://…/ws               │  + ws on /ws         │
└─────────────────┘                           └──────────┬───────────┘
                                                         │
                                                         │ detectIntent
                                                         ▼
                                              ┌──────────────────────┐
                                              │  Dialogflow ES       │
                                              │  (Google Cloud)      │
                                              └──────────────────────┘
```

1. The user types in the browser; the client sends a **JSON** frame over the WebSocket.
2. The server **parses and validates** the message, then calls **Dialogflow** with a **session id** (so follow-up turns stay in context when you use the same id).
3. Dialogflow returns **fulfillment text** (and intent metadata on the server). The server sends a **JSON** frame back to the client.
4. The UI shows the bot message or a friendly **error** if something failed.

**Development note:** Vite proxies `ws://localhost:5173/ws` to your backend using **`PORT`** from `server/.env`, so the UI port and API port can differ without changing the client.

---

## Folder structure

```
<project-root>/              (optional root package.json + concurrently)
├── client/                  # React + Vite
│   ├── src/
│   │   ├── components/      # Chat UI (messages, composer, connection badge)
│   │   ├── config/          # WebSocket URL helper (same-origin /ws in dev)
│   │   ├── constants/       # Inbound message type strings
│   │   ├── hooks/           # WebSocket + chat state
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── vite.config.js       # Dev/preview proxy: /ws → server PORT
│   └── package.json
├── server/
│   ├── src/
│   │   ├── config/          # Loads .env (PORT, GCP, language)
│   │   ├── services/        # Dialogflow client + user-friendly errors
│   │   ├── websocket/       # WebSocket server, message handler
│   │   ├── utils/           # Safe JSON parse, validation, payload helpers
│   │   └── index.js         # HTTP server + mount WebSocket
│   ├── .env                 # Your secrets (not committed)
│   ├── .env.example
│   └── package.json
├── package.json             # Root: dev, install:all, build
└── README.md
```

Service account JSON is usually **`server/credentials.json`** (see `.gitignore`).

---

## Prerequisites

- **Node.js 18+**
- A **Google Cloud** project with **Dialogflow API** enabled  
- A **Dialogflow ES** agent (not CX unless you change the code)
- A **service account** key JSON with permission to call Dialogflow (e.g. **Dialogflow API Client**)

---

## Setup

### 1. Install dependencies

From the **repository root**:

```bash
npm install
npm run install:all
```

`install:all` installs `server/` and `client/` dependencies. You can instead run `npm install` inside each folder.

### 2. Configure Dialogflow credentials

1. In [Google Cloud Console](https://console.cloud.google.com/), enable **Dialogflow API** for your project.
2. Create (or reuse) a **Dialogflow ES** agent; note the **language** (e.g. English).
3. Create a **service account**, grant a Dialogflow-capable role, and **create a JSON key**.
4. Save the key file inside the repo, for example: **`server/credentials.json`**  
   (this path is gitignored—do not commit keys).

5. Copy the example env file and edit values:

   ```bash
   copy server\.env.example server\.env
   ```

   On macOS/Linux: `cp server/.env.example server/.env`

6. Edit **`server/.env`**:

   | Variable | What to set |
   |----------|-------------|
   | `PORT` | Any free port (e.g. `3000` or `5050`). WebSocket will be `ws://127.0.0.1:<PORT>/ws`. |
   | `GOOGLE_PROJECT_ID` | Your GCP **project id** (same as in the JSON key’s `project_id`). |
   | `GOOGLE_APPLICATION_CREDENTIALS` | Path to the key file, relative to **`server/`** is fine, e.g. `./credentials.json`. |
   | `DIALOGFLOW_LANGUAGE_CODE` | Agent language, e.g. `en-US`. |

7. **Client env (optional in dev)**  
   You usually **do not** need `client/.env` for local development: Vite reads `server/.env` **`PORT`** and proxies `/ws` to the backend.  
   For a **production** build where the API is on another domain, set **`VITE_WS_URL`** (see `client/.env.example`).

### 3. Run the backend

```bash
npm run dev:server
```

You should see logs similar to:

- `HTTP:  http://127.0.0.1:<PORT>/health`
- `WebSocket: ws://127.0.0.1:<PORT>/ws`

Quick check: open `http://127.0.0.1:<PORT>/health` — expect `{"ok":true}`.

### 4. Run the frontend

In a **second** terminal:

```bash
npm run dev:client
```

Open the URL Vite prints (typically **`http://localhost:5173`**). Wait until the header shows **Connected**.

**One command for both** (from root, after `npm install` at root for `concurrently`):

```bash
npm run dev
```

---

## How WebSocket message flow works

### Connection

- Browser opens **`WebSocket`** to **`/ws`** (same host as the page in dev; Vite proxies to the Node server).
- Server accepts connections only on path **`/ws`**.

### Client → server (user sends a message)

JSON text frame:

```json
{
  "type": "user_message",
  "payload": { "text": "Hello" },
  "sessionId": "stable-id-per-browser-tab"
}
```

- **`sessionId`** is optional; if missing, the server uses a default session. The demo app stores an id in **`sessionStorage`** so refreshes keep one session when you want continuity.

### Server processing (short)

1. **Parse JSON** safely; reject invalid or empty bodies with an **error** message.
2. **Validate** `type === "user_message"` and non-empty **`payload.text`**.
3. Call **Dialogflow** `detectIntent(sessionId, text)`.
4. Reply with **`bot_message`** or **`error`**.

### Server → client (responses)

| `type` | Meaning |
|--------|---------|
| `bot_message` | Normal reply: `payload.text` is what Dialogflow returned (or a fallback if empty). |
| `error` | Validation, network, or Dialogflow failure: `payload.text` is a **user-readable** explanation. |

Examples:

```json
{ "type": "bot_message", "payload": { "text": "Hi! How can I help?" } }
```

```json
{ "type": "error", "payload": { "text": "Message cannot be empty." } }
```

---

## Common errors and fixes

| Symptom | Likely cause | What to do |
|--------|----------------|------------|
| UI stuck on **Connecting…** / **Reconnecting…** | Backend not running or wrong port | Start `npm run dev:server`. Confirm `PORT` in `server/.env` matches the log. Hit `/health`. |
| **Disconnected** immediately in dev | Vite proxy cannot reach backend | Ensure `server/.env` exists and `PORT` is correct; restart **`npm run dev:client`** after changing `server/.env` (Vite reads `PORT` at config load). |
| Dialogflow **permission** / **unauthenticated** errors | Bad or missing key | Check `GOOGLE_APPLICATION_CREDENTIALS` path (relative to `server/`). File must be readable JSON. |
| **NOT_FOUND** / agent missing | Wrong `GOOGLE_PROJECT_ID` or API not enabled | Use the same project as the agent; enable Dialogflow API; confirm agent is **ES** in that project. |
| **PERMISSION_DENIED** | Service account role | Grant **Dialogflow API Client** (or equivalent) on the project. |
| Empty bot replies | Agent has no default response | Add intents + fulfillment text in Dialogflow console; server already substitutes a short fallback if fulfillment text is empty. |
| Production build cannot connect | API on another host | Set **`VITE_WS_URL`** at build time to your real `wss://…/ws` URL. |

---

## Production build (short)

```bash
npm run build
```

Static output: **`client/dist`**. Configure your host and **`VITE_WS_URL`** if the WebSocket API is not on the same origin.

---

## Security

- **Never commit** `server/credentials.json` or real `.env` files.
- `.gitignore` excludes common secret paths; keep keys out of Git and screen recordings.

---

## Demo video script (short)

Use this as a voiceover outline (about **3–5 minutes**). Adjust timings to your recording style.

### 1) Architecture (about 60–90 seconds)

> “This project is a real-time chat demo. On the left is a **React** app built with **Vite**. It does not call Dialogflow directly from the browser—that would expose secrets.  
> Instead, the browser opens a **WebSocket** to our **Node.js** server. The server runs **Express** for a simple health endpoint and attaches a **WebSocket** server on the path **`/ws`**.  
> When a message arrives, the server calls **Google Dialogflow ES** using the official Node SDK, then sends the answer back over the same WebSocket. So the flow is: **React ↔ WebSocket ↔ Dialogflow**.”

*Optional on-screen:* show the architecture diagram from this README or the three boxes: Client → Server → Dialogflow.

### 2) WebSocket flow (about 60–90 seconds)

> “The client sends a **JSON** message with `type: user_message`, a `payload.text` string, and a **`sessionId`** so Dialogflow can keep context in the same conversation.  
> The server first **parses and validates** that JSON. If anything is wrong—invalid JSON, wrong type, empty text—it replies with `type: error` and a clear message.  
> If the message is valid, the server calls **detectIntent**, then responds with either **`bot_message`** and the fulfillment text, or **`error`** if Dialogflow or configuration failed.  
> In development, **Vite proxies** `/ws` to whatever **PORT** I set in `server/.env`, so the chat UI and API can use different ports without hard-coding.”

*Optional on-screen:* open DevTools → Network → WS, send one message, show one outbound and one inbound JSON frame (blur secrets if any).

### 3) End-to-end chat example (about 60–90 seconds)

> “I start the **backend** with `npm run dev:server` and confirm the log shows **HTTP** and **WebSocket** URLs. I open **/health** to verify the server is up.  
> Then I start the **frontend** with `npm run dev:client` and open the app. The header should show **Connected**.  
> I type a greeting—for example, ‘Hello’—and press **Send**. The user bubble appears immediately; while Dialogflow runs, the UI shows **assistant typing**.  
> When the reply arrives, it appears as a **bot** message. If I stop the server, the status shows **Reconnecting**; when I start it again, the app reconnects automatically.”

*Optional:* show one intentional bad case (e.g. stop server) and explain the **error** path in one sentence.

---

## Links

- [Dialogflow ES documentation](https://cloud.google.com/dialogflow/es/docs)
- [@google-cloud/dialogflow (Node.js)](https://www.npmjs.com/package/@google-cloud/dialogflow)
