# Web Push Notification Panel

Internal dashboard for composing and sending Cready web push notifications via
the backend FCM endpoints (`/api/notifications/*`).

## Stack

Vite + React 19 + Tailwind 3 + daisyUI + axios + react-hot-toast + lucide-react
(matches the SMLCreadyCms admin stack).

## Run

```bash
npm install
npm run dev        # http://localhost:5173 (allow-listed by backend CORS)
```

On first load, open **Settings** and enter:

- **API base URL** — defaults to `http://localhost:8000/api` (local backend)
- **Client ID** / **Client secret** — the `x-client-id` / `x-client-secret`
  pair from the backend `config.clients` list.

Credentials are stored only in the browser's localStorage; they are never
bundled into the build.

## Features

- **Audience stats** — total / active / inactive / mobile-linked device tokens
  (`GET /notifications/stats`).
- **Compose** — title, body, image, click link, with a live tray preview.
- **Targeting** — all active devices, a single mobile number, or an explicit
  list of FCM tokens.
- **Send history** — last 25 sends, with per-send success/failure counts.

## Backend endpoints used

| Method | Path | Auth |
| ------ | ---- | ---- |
| `GET`  | `/notifications/stats` | clientAuth |
| `POST` | `/notifications/send`  | clientAuth |

The matching server code lives in `backend/Lead-Push-Lender-APIs/src` under
`config/firebase.js`, `service/v1/notification.services.js`,
`controllers/v1/notification.controller.js`, and `routes/v1/notifications.js`.
