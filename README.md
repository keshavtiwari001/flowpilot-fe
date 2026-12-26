# FlowPilot Frontend

Next.js frontend for FlowPilot.

## Requirements
- Node.js 18+
- Backend API running (default: `http://localhost:4000`)

## Setup & Run

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env` from `.env.example`:
   ```bash
   cp .env.example .env
   ```
   Set the backend URL:
   ```env
   API_URL=http://localhost:4000
   ```

3. Start the dev server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:3000`.

## Other Commands
- `npm run build` — production build
- `npm start` — run production build
- `npm run lint` — run ESLint
- `npm test` — run tests

> **Windows PowerShell:** Use `npm.cmd` if `npm` scripts are blocked.
