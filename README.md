<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,50:1E293B,100:0EA5E9&height=200&section=header&text=Jana%20Academy%20Web&fontSize=48&fontColor=F8FAFC&fontAlignY=40&desc=A%20Full-Stack%20Learning%20Platform%20%E2%80%94%20Engineering%20Overview&descAlignY=60&descSize=15&animation=fadeIn" width="100%"/>

<p>
  <img src="https://img.shields.io/badge/status-production-0EA5E9?style=flat-square&labelColor=0F172A" />
  <img src="https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/backend-Node.js%20%2B%20Express-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/database-MongoDB-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/cache-Redis-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
</p>

</div>

<br/>

## Overview

**Jana Academy Web** is the digital platform for Jana Academy, consolidating community engagement, an academic daily-quiz system, live news distribution, event media management, and administrative operations into a single application.

The system is built around three engineering priorities: a cryptographically verified authorization layer, a self-hosted analytics pipeline (no third-party trackers), and a modular administrative console designed for day-to-day operational use rather than one-off configuration.

<br/>

---

<br/>

## Core Capabilities

| Area | Summary |
|---|---|
| Authentication & Access Control | Firebase-issued JWTs verified server-side against Google's public keys using RS256; strict role hierarchy between `Admin` and `Super_Admin`. |
| Administrative Console | Five-panel management interface covering platform metrics, user administration, quiz operations, historical results, and feedback review. |
| Analytics Engine | First-party, self-hosted tracking of pageviews, referrers, device data, and Core Web Vitals, aggregated into session and traffic reports. |
| Daily Quiz System | Question publishing, student submission handling, manual grading, and a persistent streak-points system. |
| Content Management | Base64-based event gallery uploads and a real-time "Today's Special" homepage banner with admin-editable content. |
| Caching Layer | Redis-backed caching of external news data with a 24-hour TTL and fallback-to-stale behavior on upstream failure. |

<br/>

---

<br/>

## Security & Access Control

Authorization is enforced at the middleware layer on every protected request.

- **Token verification.** Incoming requests are validated by fetching and locally caching Google's public certificates, then verifying the Firebase JWT signature using RS256.
- **Ban enforcement.** Users flagged as `Banned` in MongoDB are rejected at the request level. The client detects the rejection, clears local session state, and signs the user out automatically.
- **Role hierarchy.** A standard `Admin` account cannot modify the role or status of another `Admin` or `Super_Admin` account. Full administrative authority is restricted to `Super_Admin`.

<br/>

---

<br/>

## Administrative Console (`/manage`)

The console is organized into five independent panels located under `src/components/Admin/`.

<details>
<summary><strong>Panel details</strong></summary>

<br/>

| Panel | Function |
|---|---|
| Overview | Displays platform-level metrics: total users, active admins, banned accounts, and feedback volume. |
| Users Directory | Search and filter members by name, email, role, or status; inline role and ban-status management. |
| Quiz Grading Console | Publishes the active daily question and provides an evaluation interface for grading submissions and awarding points. |
| Yearly Results & JAQPL | CRUD interface for historical quiz seasons and Jana Academy Quiz Premier League standings. |
| Feedback Logs | Read-only log of all feedback and suggestions submitted by users. |

</details>

<br/>

---

<br/>

## Analytics Engine

The platform does not rely on third-party analytics services. Tracking, aggregation, and reporting are implemented natively across the client and server.

| Component | Description |
|---|---|
| Pageview Tracker | Assigns a persistent client-side identifier, records browser, referrer, and viewport data, and reports each hit to `POST /api/v1/analytics/hit`. |
| Performance Collector | Captures Time to First Byte (TTFB) and First Contentful Paint (FCP) via the native `PerformanceObserver` API. |
| Aggregation Controller | Computes bounce rate, average session duration, and top referrers, paths, countries, and operating systems from stored session data. |
| Analytics Dashboard | A dedicated reporting view, restricted to `Super_Admin`, with configurable 24-hour, 7-day, and 30-day reporting windows. |

<br/>

---

<br/>

## Additional Functional Modules

**Marquee-based result carousels.** Yearly quiz results and JAQPL leaderboard data are rendered in continuously scrolling carousels rather than static grids, implemented through a single reusable hook, `useMarqueeScroll.ts`, supporting drag, touch, and hover-to-pause interaction.

**Today's Special banner.** A homepage feature highlighting the current event, with real-time admin editing and a default fallback state when no event is configured.

**Event gallery.** Displays uploaded event media in a responsive grid. Images are serialized to Base64 client-side for direct storage in MongoDB.

**Daily quiz and streak points.** Students submit written answers to the active question and receive one of three states — pending, correct with points awarded, or incorrect. Accumulated points are displayed in the navigation bar alongside the user's profile.

**Feedback module.** A footer-integrated feedback form for collecting user suggestions, alongside academy contact information and navigation links.

<br/>

---

<br/>

## Technology Stack

**Client:** React, TypeScript, Vite, Tailwind CSS, Framer Motion, Firebase Authentication, Zustand

**Server:** Node.js, Express, MongoDB with Mongoose, Redis, jsonwebtoken

<br/>

---

<br/>

## System Architecture

```text
jana-academy-web/
├── jana-academy-client/          React + TypeScript frontend
│   ├── src/
│   │   ├── Auth/                 Authentication context & Firebase hooks
│   │   ├── assets/               Media assets and brand resources
│   │   ├── components/
│   │   │   ├── Admin/            Overview, Users, Quiz, Results, Analytics, Feedback panels
│   │   │   ├── Quiz/             Daily quiz components and result carousels
│   │   │   └── Special/          Today's Special banner component
│   │   ├── hooks/                 Custom hooks, including useMarqueeScroll
│   │   ├── pages/                  Home, About, Gallery, ManageWebsite, Profile
│   │   └── store/                  Zustand global authentication store
│
└── jana-academy-server/          Express + Node.js backend
    ├── src/
    │   ├── Config/                Redis connection configuration
    │   ├── Controllers/           News, Auth, Gallery, Quiz, Feedback, Admin, Analytics
    │   ├── Middleware/            Token verification and role authorization
    │   ├── Schema/                User, Gallery, Special, Question, Answer, Feedback, Visit, Vital
    │   ├── Routes/                API endpoint definitions
    │   └── Utils/                 Certificate caching and cryptographic validation
```

<br/>

---

<br/>

## API Reference

<details>
<summary><strong>Public & User Endpoints</strong></summary>

<br/>

All routes require an `Authorization: Bearer <idToken>` header, with the exception of `/news`.

| Method | Route | Description |
|---|---|---|
| `GET` | `/api/v1/news` | Retrieves regional news, served through Redis cache |
| `POST` | `/api/v1/users/sync` | Synchronizes a Google login with MongoDB; returns points, status, and role |
| `GET` | `/api/v1/gallery` | Retrieves the event gallery, sorted by creation date |
| `GET` | `/api/v1/special` | Retrieves the active "Today's Special" details |
| `GET` | `/api/v1/question/active` | Retrieves the active quiz question and the requesting user's submission status |
| `POST` | `/api/v1/question/answers` | Submits an answer to the active quiz question |
| `POST` | `/api/v1/feedback` | Submits a feedback or suggestion record |
| `POST` | `/api/v1/analytics/hit` | Records a pageview event |
| `POST` | `/api/v1/analytics/vital` | Records Core Web Vitals measurements |

</details>

<details>
<summary><strong>Administrative Endpoints</strong> (Admin / Super Admin only)</summary>

<br/>

| Method | Route | Description |
|---|---|---|
| `POST` | `/api/v1/gallery` | Uploads a new gallery event card |
| `POST` | `/api/v1/special` | Creates or updates the "Today's Special" card |
| `POST` | `/api/v1/question` | Publishes a new quiz question and deactivates prior ones |
| `GET` | `/api/v1/admin/stats` | Retrieves core platform metrics |
| `GET` | `/api/v1/admin/users` | Retrieves the user list, sorted by streak points |
| `PATCH` | `/api/v1/admin/users/:id/role` | Updates a user's role, subject to hierarchy restrictions |
| `PATCH` | `/api/v1/admin/users/:id/status` | Bans or unbans a user account, subject to hierarchy restrictions |
| `GET` | `/api/v1/admin/questions/answers` | Retrieves submissions for the active quiz question |
| `PATCH` | `/api/v1/admin/answers/:id/grade` | Grades a submitted answer and awards streak points |
| `GET` | `/api/v1/admin/feedback` | Retrieves all logged feedback records |
| `GET` | `/api/v1/analytics/stats` | Retrieves live analytics data; restricted to `Super_Admin` |

</details>

<br/>

---

<br/>

<div align="center">

<sub>Developed and maintained by <strong>JACOBIAN01</strong></sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0EA5E9,50:1E293B,100:0F172A&height=100&section=footer" width="100%"/>

</div>