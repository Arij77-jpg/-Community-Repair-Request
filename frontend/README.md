# FixLocal — Community Repair Requests Frontend

A next-generation **Civic Tech** React frontend built for the `projet JEE` Community Repair Requests platform.

## Tech Stack
- **React 19 + TypeScript + Vite 6**
- **Tailwind CSS v4** (Bento Grid layout, crisp borders, `rounded-2xl` cards, subtle glassmorphism)
- **Framer Motion** (staggered reveals, `layoutId` sliding pills & view toggle, spring `"Me Too"` bursts, draggable Before/After slider, slide-over drawers, ambient urgent pulse)
- **Lucide React** (clean iconography)

## Quick Start (Terminal or IntelliJ IDEA)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173`.

**Running inside IntelliJ IDEA:**
1. Open the **Terminal** tool window in IntelliJ and run `cd frontend && npm run dev`.
2. (Optional) Start your **WildFly 41** run configuration — Vite automatically proxies `/community-repair/api/*` (`vite.config.ts`) and switches the navbar badge from **Hub** to **Live**.

## Key Features
- **Sticky Glassmorphic Navbar**: Minimalist logo, `Ctrl K` search, animated **List View ↔ Interactive Map View** toggle (`layoutId`), "Report an Issue" CTA, notifications center, and clickable **User Profile Pill** with earned points & badge
- **Bento Hero & Animated Live Stats**: Issues fixed this month, avg. response time, **38 active volunteers**, and community fixes joined
- **Interactive Feed**: `All`, `Roads`, `Lighting`, `Parks`, `Urgent`, and `Community Fix` filter tabs with sliding `layoutId` pill
- **Modern Issue Cards**: Photo zoom-on-hover, status pills, pulsing urgent indicators, **"Me Too"** confirmation button (spring pop + halo burst), comments, and **Quick Share** button (Copy Link, WhatsApp & unique QR preview modal)
- **Interactive Before / After Slider**: Fixed issues feature a draggable pointer/touch comparison slider to inspect real repairs
- **Delivery-Style 4-Step Tracking Drawer**: `1. Reported → 2. Verified → 3. In Progress (with team & ETA) → 4. Repaired`, plus **Community Verification** ("Yes, it's fixed!" / "Still broken")
- **Community Fix Volunteer Mode**: Weekend cleanup & painting events with live **"Join & Help"** progress bar
- **Smart Anti-Duplicate Alert**: Inside the Report Drawer, typing a matching street/title or selecting a nearby category alerts the user to boost the existing report with **"Me Too"** instead of duplicating it
- **Interactive Map View & Heatmap**: Full-width stylized neighborhood map with color-coded pulsing pins (Red = Urgent, Amber = In Progress, Emerald = Fixed, Teal = Community Fix) and toggleable **Heatmap Overlay**
- **Gamification & Neighborhood Heroes**: Clickable leaderboard cards and profile pill revealing level progress, earned points, and impact badges
