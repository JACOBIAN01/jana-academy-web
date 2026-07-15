<div align="center">

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0F172A,50:1E293B,100:0EA5E9&height=200&section=header&text=Jana%20Academy%20Web&fontSize=48&fontColor=F8FAFC&fontAlignY=40&desc=Community%2C%20Quiz%20%26%20Operations%20Platform%20%E2%80%94%20Engineering%20Overview&descAlignY=60&descSize=14&animation=fadeIn" width="100%"/>

<p>
  <img src="https://img.shields.io/badge/status-production-0EA5E9?style=flat-square&labelColor=0F172A" />
  <img src="https://img.shields.io/badge/frontend-React%20%2B%20TypeScript-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/backend-Node.js%20%2B%20Express-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/database-MongoDB-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/cache-Redis-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/realtime-Socket.io-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
  <img src="https://img.shields.io/badge/license-proprietary-1E293B?style=flat-square&labelColor=0F172A&color=64748B" />
</p>

<p>
  <sub>Closed-source production codebase &nbsp;•&nbsp; Engineering &amp; architecture reference &nbsp;•&nbsp; Not an installable open-source project</sub>
</p>

<p>
  <a href="#product-showcase">Showcase</a> •
  <a href="#platform-overview">Overview</a> •
  <a href="#platform-at-a-glance">At a Glance</a> •
  <a href="#core-capabilities">Capabilities</a> •
  <a href="#system-architecture">Architecture</a> •
  <a href="#technology-stack">Stack</a> •
  <a href="#security-architecture">Security</a> •
  <a href="#administrative-console">Console</a> •
  <a href="#first-party-analytics">Analytics</a> •
  <a href="#api-architecture">API</a> •
  <a href="#performance--scalability">Performance</a>
</p>

</div>

<br/>

---

<a id="product-showcase"></a>
## Product Showcase

<div align="center">

<table>
<tr>
<td align="center" width="50%">
<strong>Homepage</strong><br/><br/>
<img src="./docs/screenshots/homepage.png" alt="Homepage" width="100%" /><br/>
<sub>Real-time "Today's Special" banner and platform entry point</sub>
</td>
<td align="center" width="50%">
<strong>Daily Quiz Experience</strong><br/><br/>
<img src="./docs/screenshots/daily-quiz.png" alt="Daily Quiz" width="100%" /><br/>
<sub>Question submission and streak-point tracking</sub>
</td>
</tr>
<tr>
<td align="center" width="50%">
<strong>Administrative Console</strong><br/><br/>
<img src="./docs/screenshots/admin-console.png" alt="Admin Console" width="100%" /><br/>
<sub>Five-panel operational management interface</sub>
</td>
<td align="center" width="50%">
<strong>Analytics Dashboard</strong><br/><br/>
<img src="./docs/screenshots/analytics-dashboard.png" alt="Analytics Dashboard" width="100%" /><br/>
<sub>First-party traffic, session, and Web Vitals reporting</sub>
</td>
</tr>
<tr>
<td align="center" width="50%">
<strong>Event Gallery</strong><br/><br/>
<img src="./docs/screenshots/event-gallery.png" alt="Event Gallery" width="100%" /><br/>
<sub>Responsive event media grid</sub>
</td>
<td align="center" width="50%">
<strong>Live Quiz Arena</strong><br/><br/>
<img src="./docs/screenshots/live-quiz-arena.png" alt="Live Quiz Arena" width="100%" /><br/>
<sub>WebSocket-synchronized multiplayer quiz session</sub>
</td>
</tr>
</table>

<sub>Screenshot placeholders — replace the paths above with production assets from <code>./docs/screenshots/</code>.</sub>

</div>

<br/>

---

<a id="platform-overview"></a>
## Platform Overview

**Jana Academy Web** is the digital operations platform for Jana Academy. It consolidates community engagement, an academic daily-quiz system, a real-time live quiz arena, event media management, first-party analytics, and administrative operations into a single production application.

The system is built around three engineering priorities:

- A **cryptographically verified authorization layer**, built on Firebase-issued tokens validated server-side against Google's public keys.
- A **self-hosted, first-party analytics pipeline**, with no third-party tracking dependencies.
- A **modular administrative console**, designed for continuous day-to-day operational use rather than one-time configuration.

<br/>

---

<a id="platform-at-a-glance"></a>
## Platform at a Glance

<div align="center">

| Domain | Implementation |
|---|---|
| **Authentication** | Firebase Authentication, verified server-side via RS256 JWT signature validation |
| **Authorization** | Role hierarchy — `Admin` and `Super_Admin` — enforced at the middleware layer |
| **Administration** | Five-panel console (`/manage`) covering metrics, users, quiz, results, and feedback |
| **Quiz Operations** | Daily quiz publishing, manual grading, and a real-time Live Quiz Arena over WebSocket |
| **Analytics** | Self-hosted pageview, session, referrer, device, and Core Web Vitals tracking |
| **Caching** | Redis-backed news caching with 24-hour TTL and stale-fallback on upstream failure |
| **Content Management** | Event gallery and an admin-editable "Today's Special" homepage banner |
| **User Engagement** | Persistent streak-points system tied to quiz performance |

</div>

<br/>

---

<a id="core-capabilities"></a>
## Core Capabilities

| Capability | Summary |
|---|---|
| **Authentication & Access Control** | Firebase-issued JWTs verified server-side against Google's public keys using RS256; strict role hierarchy between `Admin` and `Super_Admin`. |
| **Administrative Console** | Five-panel management interface covering platform metrics, user administration, quiz operations, historical results, and feedback review. |
| **First-Party Analytics** | Self-hosted tracking of pageviews, referrers, device data, and Core Web Vitals, aggregated into session and traffic reports. |
| **Daily Quiz System** | Question publishing, student submission handling, manual grading, and a persistent streak-points system. |
| **Live Quiz Arena** | Real-time, WebSocket-synchronized multiplayer quiz sessions with sequential question release and live grading. |
| **Content & Event Management** | Base64-based event gallery uploads and a real-time, admin-editable "Today's Special" homepage banner. |
| **Caching Layer** | Redis-backed caching of external news data with a 24-hour TTL and fallback-to-stale behavior on upstream failure. |
| **Feedback Management** | Footer-integrated feedback capture with a dedicated administrative review log. |

<br/>

---

<a id="system-architecture"></a>
## System Architecture

```mermaid
flowchart LR
    U["Users"] --> C["React + TypeScript Client"]
    C --> FA["Firebase Authentication"]
    C -->|"Bearer idToken"| API["Express API"]
    API --> MW["Auth & Authorization Middleware"]
    MW -->|"RS256 verification"| CERT["Cached Google Public Certificates"]
    MW --> CTRL["Application Controllers"]
    CTRL --> DB["MongoDB"]
    CTRL --> CACHE["Redis Cache"]
    CTRL --> EXT["External News Service"]
    C -->|"pageview / vitals"| AN["Analytics Collector"]
    AN --> API
    CTRL --> WS["Socket.io Live Session Layer"]
    WS --> C
```

**Client layer.** The React and TypeScript single-page application handles routing, authentication state (via Zustand), and rendering, while delegating identity to Firebase.

**Authentication & authorization.** Every protected request carries a Firebase ID token, which the Express middleware layer verifies against cached Google public certificates before applying role-based access rules.

**Application layer.** Domain controllers handle news, quiz, gallery, feedback, admin, and analytics logic, reading and writing through Mongoose models.

**Data layer.** MongoDB serves as the system of record; Redis caches externally sourced news data to reduce upstream calls and absorb transient failures.

**Real-time layer.** Socket.io powers the Live Quiz Arena, broadcasting session state and question releases to connected clients.

<br/>

---

<a id="technology-stack"></a>
## Technology Stack

<table>
<tr>
<td valign="top" width="50%">

**Frontend**

<img src="https://img.shields.io/badge/React-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
<img src="https://img.shields.io/badge/TypeScript-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
<img src="https://img.shields.io/badge/Vite-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
<img src="https://img.shields.io/badge/Tailwind%20CSS-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

**State Management**

<img src="https://img.shields.io/badge/Zustand-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

**Animation & UI**

<img src="https://img.shields.io/badge/Framer%20Motion-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

**Authentication**

<img src="https://img.shields.io/badge/Firebase%20Auth-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

</td>
<td valign="top" width="50%">

**Backend**

<img src="https://img.shields.io/badge/Node.js-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
<img src="https://img.shields.io/badge/Express-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
<img src="https://img.shields.io/badge/Socket.io-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
<img src="https://img.shields.io/badge/jsonwebtoken-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

**Database**

<img src="https://img.shields.io/badge/MongoDB-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />
<img src="https://img.shields.io/badge/Mongoose-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

**Caching**

<img src="https://img.shields.io/badge/Redis-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

**Analytics**

<img src="https://img.shields.io/badge/PerformanceObserver%20API-1E293B?style=flat-square&labelColor=0F172A&color=38BDF8" />

</td>
</tr>
</table>

<br/>

---

<a id="security-architecture"></a>
## Security Architecture

Authorization is enforced at the middleware layer on every protected request. No aspect of access control depends on client-side trust.

```mermaid
flowchart LR
    REQ["Incoming Request + Bearer idToken"] --> MW["Auth Middleware"]
    MW --> CACHE{"Certificate Cached?"}
    CACHE -->|"Yes"| VERIFY["Verify RS256 Signature"]
    CACHE -->|"No"| FETCH["Fetch Google Public Certificates"]
    FETCH --> VERIFY
    VERIFY --> VALID{"Signature Valid?"}
    VALID -->|"No"| REJECT["401 Unauthorized"]
    VALID -->|"Yes"| BAN{"User Banned?"}
    BAN -->|"Yes"| REJECT
    BAN -->|"No"| ROLE{"Role Sufficient?"}
    ROLE -->|"No"| FORBID["403 Forbidden"]
    ROLE -->|"Yes"| ALLOW["Controller Executes"]
```

- **Token verification.** Incoming requests are validated by fetching and locally caching Google's public certificates, then verifying the Firebase JWT signature using RS256.
- **Ban enforcement.** Users flagged as `Banned` in MongoDB are rejected at the request level. The client detects the rejection, clears local session state, and signs the user out automatically.
- **Role hierarchy.** A standard `Admin` account cannot modify the role or status of another `Admin` or `Super_Admin` account. Full administrative authority is restricted to `Super_Admin`.

This design reduces trust in any single layer, but no system is entirely free of risk; access control is continuously reviewed rather than treated as a solved problem.

<br/>

---

<a id="administrative-console"></a>
## Administrative Console

The `/manage` console is the operational backbone of the platform — used continuously for grading, moderation, and platform oversight rather than as an occasional settings page. It is organized into five independent panels under `src/components/Admin/`.

<details>
<summary><strong>Panel details</strong></summary>

<br/>

| Panel | Function |
|---|---|
| **Overview** | Displays platform-level metrics: total users, active admins, banned accounts, and feedback volume. |
| **Users Directory** | Search and filter members by name, email, role, or status; inline role and ban-status management. |
| **Quiz Grading Console** | Publishes the active daily question and provides an evaluation interface for grading submissions and awarding points. |
| **Yearly Results & JAQPL** | CRUD interface for historical quiz seasons and Jana Academy Quiz Premier League standings. |
| **Feedback Logs** | Read-only log of all feedback and suggestions submitted by users. |

</details>

<br/>

---

<a id="first-party-analytics"></a>
## First-Party Analytics

The platform does not rely on third-party analytics services. Tracking, aggregation, and reporting are implemented natively across the client and server.

```mermaid
flowchart LR
    B["Browser Interaction"] --> AC["Analytics Collector"]
    AC -->|"POST /analytics/hit"| API["Express API"]
    AC -->|"POST /analytics/vital"| API
    API --> DB["Persistent Storage (MongoDB)"]
    DB --> AGG["Aggregation Controller"]
    AGG --> DASH["Super Admin Analytics Dashboard"]
```

| Component | Description |
|---|---|
| **Pageview Tracker** | Assigns a persistent client-side identifier, records browser, referrer, and viewport data, and reports each hit to `POST /api/v1/analytics/hit`. |
| **Performance Collector** | Captures Time to First Byte (TTFB) and First Contentful Paint (FCP) via the native `PerformanceObserver` API. |
| **Aggregation Controller** | Computes bounce rate, average session duration, and top referrers, paths, countries, and operating systems from stored session data. |
| **Analytics Dashboard** | A dedicated reporting view, restricted to `Super_Admin`, with configurable 24-hour, 7-day, and 30-day reporting windows. |

<br/>

---

<a id="daily-quiz--engagement-system"></a>
## Daily Quiz & Engagement System

**Daily quiz.** Students submit written answers to the active question and receive one of three states — pending, correct with points awarded, or incorrect. Accumulated streak points are displayed in the navigation bar alongside the user's profile.

**Live Quiz Arena.** A real-time, multiplayer-style quiz room powered by WebSocket (Socket.io) synchronization. Admins or quiz masters can create, start, and end live sessions; release questions sequentially to the room; and grade student submissions as they arrive. Students receive push notifications when new questions are released and evaluated.

**Streak points.** A persistent scoring system tied to correct submissions, reinforcing continued participation over time.

<br/>

---

<a id="content--event-management"></a>
## Content & Event Management

**Today's Special banner.** A homepage feature highlighting the current event, with real-time admin editing and a default fallback state when no event is configured.

**Event gallery.** Displays uploaded event media in a responsive grid. Images are serialized to Base64 client-side for direct storage in MongoDB.

**Marquee-based result carousels.** Yearly quiz results and JAQPL leaderboard data are rendered in continuously scrolling carousels rather than static grids, implemented through a single reusable hook, `useMarqueeScroll.ts`, supporting drag, touch, and hover-to-pause interaction.

**Feedback module.** A footer-integrated feedback form for collecting user suggestions, alongside academy contact information and navigation links.

<br/>

---

<a id="api-architecture"></a>
## API Architecture

The API is presented here as an architectural reference, not as public developer documentation.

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
| `GET` | `/api/v1/sessions` | Retrieves the list of all sessions |
| `GET` | `/api/v1/sessions/active` | Retrieves the active live session, active question, and user submission |
| `GET` | `/api/v1/sessions/:id` | Retrieves details of a specific session |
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
| `POST` | `/api/v1/sessions` | Creates a new live session (sets previous ones to inactive) |
| `POST` | `/api/v1/sessions/:id/start` | Starts a live session (updates status to `Started`) |
| `POST` | `/api/v1/sessions/:id/end` | Ends a live session (updates status to `Ended`) |
| `POST` | `/api/v1/sessions/:sessionId/question` | Releases a question in a live session (broadcasts via WebSocket) |
| `DELETE` | `/api/v1/sessions/:id` | Permanently deletes a session and all associated questions and answers |

</details>

<br/>

---

<a id="project-architecture"></a>
## Project Architecture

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

<a id="performance--scalability"></a>
## Performance & Scalability

A production-readiness pass focused on database access patterns, backend memory usage, and frontend network efficiency ahead of a launch expected to handle several hundred concurrent users.

**Database indexing.** Compound and single-field indexes were added to eliminate collection scans on hot paths:
- `Answer`: compound unique index on `{ questionId: 1, userId: 1 }`, preventing duplicate submissions and speeding up grading queries.
- `Visit` / `Vital`: indexes on `createdAt` and `{ metric: 1, createdAt: 1 }` to accelerate analytics aggregation.
- `Question` / `Session`: indexes on `sessionId` and `isActive` to speed up Live Quiz Arena loading.

**Backend efficiency.** The primary analytics stats query was rewritten to select only `visitorId` and `createdAt` with `.lean()`, avoiding full Mongoose document hydration and substantially reducing memory and CPU load during high-traffic scans.

**Client network efficiency.** Core Web Vitals (FCP, TTFB) reporting was changed to fire once per page load rather than on every client-side route transition, meaningfully reducing reporting traffic.

**Caching strategy.** Redis caches externally sourced news data with a 24-hour TTL and serves stale data on upstream failure rather than surfacing an error to the user.

**Current limitations.** These optimizations address known bottlenecks identified during the audit; they are not the result of formal load testing, and no specific concurrent-user capacity is guaranteed beyond the traffic levels the platform currently serves.

<br/>

---

<a id="engineering-highlights"></a>
## Engineering Highlights

- **First-party analytics instead of third-party tracking** — full ownership of pageview, session, and Web Vitals data with no external dependency.
- **Cryptographic Firebase token verification** — RS256 signature validation against cached Google public certificates on every protected request.
- **Redis stale-fallback caching** — external news data continues serving from cache during upstream outages instead of failing the request.
- **Reusable marquee interaction system** — a single `useMarqueeScroll` hook powers all scrolling leaderboard and results carousels.
- **Real-time Live Quiz Arena** — Socket.io-based session lifecycle management with sequential question broadcast and live grading.
- **Enforced role hierarchy** — administrative privilege boundaries enforced server-side, not just hidden in the UI.
- **Lean, index-aware queries** — analytics and grading queries tuned to avoid full document hydration and collection scans.

<br/>

---

<a id="future-technical-direction"></a>
## Future Technical Direction

The following are under consideration as future engineering investments, not currently implemented capabilities:

- Object storage (e.g. S3-compatible) for gallery media, replacing Base64 storage in MongoDB.
- CDN-based delivery for static and media assets.
- Further database indexing as query patterns evolve.
- Horizontal scaling of the Express API layer.
- Background job processing for analytics aggregation and grading workflows.
- Improved observability (structured logging, tracing, alerting).
- Expanded automated test coverage.
- CI/CD pipeline improvements.

<br/>

---

<a id="maintainer"></a>
## Maintainer

<div align="center">

<sub>Developed and maintained by <strong>JACOBIAN01</strong></sub>

<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0EA5E9,50:1E293B,100:0F172A&height=100&section=footer" width="100%"/>

</div>