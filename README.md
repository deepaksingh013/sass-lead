# LeadPilot CRM — static clickable prototype

All 68 panel screens from *LeadPilot_CRM_Panel_Screens_Final*, built with **Next.js 15 (App Router) + TypeScript (strict)**.
There are **no APIs and no backend**. Every screen uses static data from `src/lib/data.ts`, and every action (assign, transfer, update, upload, undo…) works only in memory, so you can click through the full flow.

## Run

```bash
npm install
npm run dev          # http://localhost:3000
# or production
npm run build && npm start
```

## Demo logins (also one-click buttons on the login page)

| Role | Email | Password | Lands on |
|---|---|---|---|
| Admin (owner) | admin@acmerealty.in | Admin@123 | /dashboard |
| Team Leader | amit@acmerealty.in | Leader@123 | /dashboard |
| Agent | priya@acmerealty.in | Agent@123 | /my-day |
| Super Admin (LeadPilot) | super@leadpilot.app | Super@123 | /super |

Each role gets its own sidebar and route access, enforced by `src/middleware.ts`. For example, agents can't open Setup, and a Team Leader can't manage users.

## Screen index

Open **/screens** (or user menu → *All screens index*). It lists all 68 screens by PDF number, each linked to its route. Popup screens open straight away, for example `/leads?open=assign-many`.

## Structure

```
src/
  app/login/              login with static credentials
  app/(panel)/            all panel screens (role-guarded layout + sidebar)
  components/ui.tsx       server-safe UI primitives (Card, Stat, Badge, Transcript…)
  components/interactive.tsx  client widgets (Modal, Drawer, Toast+Undo, Chips, Player…)
  components/lead-modals.tsx  shared lead popups (assign, transfer, update, transcript…)
  lib/auth.ts             demo users + session cookie name
  lib/data.ts             all static data
  lib/nav.ts              sidebar per role + screen index
```
