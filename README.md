# Timed Quiz Platform

A full-stack, timed online assessment platform built with a luxury white editorial aesthetic, server-enforced timing, anti-cheat proctoring, and live leaderboards.

- **Live Demo:** https://timed-quiz-platform-six.vercel.app
- **Repository:** https://github.com/sushantheppapula-prog4/timed-quiz-platform
- **Demo Video:**https://www.loom.com/share/1fa07b59a6b54bfab96c749567110366

---

## Demo Credentials

Use either the one-click **Try as Student** / **Try as Teacher** buttons on the login screen or sign in manually:

| Role | Email | Password |
| :--- | :--- | :--- |
| **Student** | `student@demo.com` | `tryhackme` |
| **Teacher** | `teacher@demo.com` | `tryhackme` |

---

## Key Features

### Authentication & Role-Based Access
- Secure registration and login backed by **Supabase** (PostgreSQL) with bcrypt-hashed passwords.
- Role-based dashboards for **Students** and **Teachers**.
- One-click **Quick Demo Access** buttons for instant evaluator testing.

### Student Assessment Experience
- **Server-Synced Timer:** Calculates remaining time from server timestamps (`server_time` and `expires_at`) to prevent client-side clock manipulation. Auto-submits when time runs out.
- **Anti-Cheat Proctoring (`useQuizProctoring`):**
  - Detects tab switches (`visibilitychange`) and window focus loss (`blur`).
  - Blocks copy, cut, paste, and right-click context menu during active attempts.
  - Displays a live warning counter and auto-submits after 3 strikes.
- **Editorial UI:** Clean split-screen layout with custom hand-drawn SVG pencil-sketch illustrations and responsive progress tracking.

### Teacher Studio & Leaderboards
- **Upgraded Quiz Builder:** Supports **Single Choice** and **Multi Select** questions, customizable **points per question**, dynamic **+ Add Option** / remove controls, and custom time limits.
- **Live Leaderboards:** Real-time ranking based on verified server submissions (score and completion time).
- **One-Click CSV Export:** Download student leaderboard results as a `.csv` file directly from the browser.

---

## Tech Stack

- **Frontend:** React (Vite), Custom CSS (Luxury White Editorial theme), SVG Illustrations
- **Backend:** Node.js, Express.js (`trust proxy` configured for Vercel rate limiting)
- **Database & Auth:** Supabase (PostgreSQL), bcrypt password hashing
- **Deployment:** Vercel (frontend and backend)

---

## Project Structure

```text
timed-quiz-platform/
├── client/                 # React (Vite) frontend
│   ├── src/
│   │   ├── App.jsx         # Core UI, Quiz Builder, Proctoring hook, CSV export
│   │   ├── App.css         # Editorial styling and layout
│   │   ├── api.js          # API fetch wrapper and auth helpers
│   │   └── main.jsx        # Entry point
│   └── package.json
└── server/                 # Express.js backend
    ├── src/
    │   └── index.js        # API routes, auth, rate limiting, trust proxy
    └── package.json