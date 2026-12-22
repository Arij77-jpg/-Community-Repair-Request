# FixLocal — Community Repair Requests Frontend

A modern, approachable **Civic Tech** React frontend built for the `projet JEE` Community Repair Requests platform.

## Tech Stack
- **React 19 + TypeScript + Vite 6**
- **Tailwind CSS v4** (Bento Grid layout, crisp borders, subtle glassmorphism)
- **Framer Motion** (staggered reveals, `layoutId` sliding filter pill, spring upvote bursts, slide-over drawers, ambient urgent pulse)
- **Lucide React** (clean iconography)

## Quick Start

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

## Automatic Backend Integration
This frontend works **out of the box** with realistic mock data and Unsplash photography. When your WildFly Jakarta EE server is running on `http://localhost:8080/community-repair`:
- Vite proxies `/community-repair/api/*` automatically (`vite.config.ts`).
- The navbar badge switches from **Hub** to **Live**.
- Submitting the "Report an Issue" drawer calls `POST /community-repair/api/issues` and returns the real `CR-XXXX-XXXX` ticket code.
- Ticket tracking queries `GET /community-repair/api/issues/track/{code}`.

## Features
- Sticky glassmorphic navbar with `Ctrl K` search, live API status badge, notification center, and primary CTA
- Bento Hero header with animated counting community stats
- Filterable repair feed (`All`, `Roads`, `Lighting`, `Parks`, `Urgent`) with sliding pill indicator, status filters, and sorting
- Modern cards with photo zoom-on-hover, status pills, pulsing urgent indicators, spring upvote button, and comment count
- Slide-over **Report an Issue** drawer with drag-and-drop photo preview, category chips, clickable mini-map pin picker, urgency selector, validation, and receipt screen
- Slide-over **Issue Detail** drawer with progress stepper, tracking code copy button, activity timeline, and live neighbor comments
- Stylized interactive **Neighborhood Map** with pulsing urgent pins and tooltip cards
- **Top Contributors** mini-leaderboard & quick **Ticket Code Tracker**
