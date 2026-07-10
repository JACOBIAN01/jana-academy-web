# Jana Academy Web

A modern full-stack web platform for **Jana Academy**, built to bring the academy's learning community, quiz culture, news updates, student feedback, and administrative controls into one cohesive, premium, and fully responsive digital space.

---

## 🚀 Key Features

### 🔒 1. Advanced Security & Role-Based Access Control (RBAC)
- **Firebase JWT Authentication**: Validates Google ID tokens cryptographically using Google public certificates, checking signatures with `RS256` encryption.
- **Account Ban Enforcements**: Instantly rejects network queries from users marked as `Banned` in MongoDB. The client catches these exceptions to automatically sign out the user, clear local session stores, and alert the user.
- **Administrative Hierarchies**: Restricts administrative role changes and status bans so that regular `Admin` accounts cannot demote or ban other `Admin` or `Super_Admin` profiles. Only `Super_Admin` retains complete domain clearance.

### 📊 2. Modular Admin Dashboard (`/manage`)
A clean, tabbed administration panel restricted only to `Admin` and `Super_Admin` roles:
- **Overview & Metrics**: Key stats showing Total Users, Active Admins, Banned Accounts, Gallery Uploads, and Feedback logs.
- **User Directory**: Search and filter members dynamically by name, email, role, or status with inline controls to demote/promote roles or ban/unban accounts.
- **Daily Quiz Console**: Form to publish today's riddle and a tabular evaluation deck to review, grade (Correct/Incorrect), and award streak points to student submissions.
- **Feedback Logs**: Reviews all comments and suggestions submitted by student members.

### 🖼️ 3. Event Gallery & Showcase (`/gallery`)
- Displays academy event captures in a responsive card grid.
- Authenticated administrators can upload new captures with a description text directly from the page. Supports local file selection (automatically converted to Base64) or direct image URL fallbacks.

### 🌟 4. Today's Special featured Day
- A premium banner displayed at the top of the Home Page (preceding the News Feed) showcasing the event of the day.
- **Graceful Fallback**: If the database is empty, the banner automatically falls back to rendering a default academy welcome card rather than hiding.
- Admins can update the text and photo in real time via a quick overlay editor.

### 🧠 5. Test Your Knowledge (Daily Quiz)
- A daily academic quiz card loaded below the News Feed.
- Allows students to submit answer descriptions and displays grading feedback (Evaluation Pending, Correct + Points Awarded, or Incorrect) instantly upon evaluation by administrators.
- **Streak Points Badge**: Celebrates student scores directly beside their profile avatar in the Navbar (`Welcome, Name (pts)`).

### 💬 6. Light-Themed Feedback Footer
- Relocated the feedback form directly into a beautiful, light-themed footer styled with Jana Academy's signature rose/pink color scheme.
- Contains the academy's location address, phone/email contact information, fast navigation links, social channel buttons, copyright text, and the student feedback uploader.
- Styled as a **Sticky Footer** to remain anchored to the bottom of the page across all screen sizes.

---

## 🛠️ Tech Stack

### Frontend Client
- **React & TypeScript**: Core component logic.
- **Vite**: Ultra-fast hot-module replacement and compilation.
- **Tailwind CSS**: Custom component design.
- **Framer Motion**: Smooth entry animations and slide-up transitions.
- **Firebase Authentication**: Client side session provider.

### Backend Server
- **Node.js & Express**: API gateway.
- **MongoDB & Mongoose**: Database management.
- **Redis Caching**: Caches news responses (24-hour TTL) with error fallbacks to keep the platform fast and online.
- **jsonwebtoken**: Cryptographic signature validation.

---

## 📂 Project Architecture

```text
jana-academy-web/
├── jana-academy-client/       # React + TS Frontend
│   ├── src/
│   │   ├── Auth/             # Context authentication & Firebase hooks
│   │   ├── assets/           # Media files & brand logos
│   │   ├── components/
│   │   │   ├── About/        # Modular About page subsections
│   │   │   ├── Auth/         # Sign-in templates & sign-out buttons
│   │   │   ├── Feedback/     # Feedbacks components
│   │   │   ├── Footer/       # Cohesive light-themed Footer
│   │   │   ├── Navbar/       # Responsive navigation bar with Points badge
│   │   │   ├── News/         # News cards and loading skeletons
│   │   │   ├── Quiz/         # Test Your Knowledge & QPL tables
│   │   │   └── Special/      # Today's Special day banner
│   │   ├── pages/            # Page-level containers (Home, About, Gallery, ManageWebsite, Profile)
│   │   └── store/            # Zustand global auth state store
└── jana-academy-server/       # Express + Node Backend
    ├── src/
    │   ├── Config/           # Centralized Redis connection instance
    │   ├── Controllers/      # Business logic (News, Auth, Gallery, Quiz, Feedback, Admin)
    │   ├── Middleware/       # token verification & authorizeRoles checks
    │   ├── Schema/           # MongoDB schemas (User, Gallery, Special, Question, Answer, Feedback)
    │   ├── Routes/           # API endpoints routing mapping
    │   └── Utils/            # Centralized certificate caching & crypto validation
```

---

## 🔌 API Routes Reference

All routes require a valid Firebase ID Token passed in the `Authorization: Bearer <idToken>` header (except public news reads).

### Public & User Endpoints
| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/v1/news` | Serves live Kolkata news (caching-enabled via Redis) |
| `POST` | `/api/v1/users/sync` | Syncs Google logins to MongoDB. Returns user points, status, and role |
| `GET` | `/api/v1/gallery` | Fetches all gallery cards (sorted by creation date) |
| `GET` | `/api/v1/special` | Fetches Today's Special featured day details |
| `GET` | `/api/v1/question/active` | Fetches the active daily quiz question and user's answer status |
| `POST` | `/api/v1/question/answers` | Submits a user's answer for the active daily question |
| `POST` | `/api/v1/feedback` | Saves a student feedback/suggestion record |

### Administrative Endpoints (Admin & Super Admin Roles)
| Method | Route | Description |
| --- | --- | --- |
| `POST` | `/api/v1/gallery` | Uploads a new event card (bio + base64 image) |
| `POST` | `/api/v1/special` | Upserts Today's Special day card |
| `POST` | `/api/v1/question` | Publishes a new daily quiz question (deactivates previous questions) |
| `GET` | `/api/v1/admin/stats` | Calculates metrics (user counts, admins, banned, feedback) |
| `GET` | `/api/v1/admin/users` | Lists all users in the system (sorted by points) |
| `PATCH` | `/api/v1/admin/users/:id/role` | Updates user role (restricted by hierarchy) |
| `PATCH` | `/api/v1/admin/users/:id/status` | Bans or unbans a user account (restricted by hierarchy) |
| `GET` | `/api/v1/admin/questions/answers` | Retrieves student answer submissions for the active question |
| `PATCH` | `/api/v1/admin/answers/:id/grade` | Grades a student answer as correct/incorrect and awards streak points |
| `GET` | `/api/v1/admin/feedback` | Logs all student feedback reports |

---

## 🛠️ Getting Started & Setup

### Clone Project
```bash
git clone https://github.com/JACOBIAN01/jana-academy-web.git
cd jana-academy-web
```

### Client Setup
1. Navigate to `/jana-academy-client` and install dependencies:
   ```bash
   cd jana-academy-client
   npm install
   ```
2. Create a `.env` file inside `jana-academy-client`:
   ```env
   VITE_API_URL=http://localhost:8000
   VITE_FIREBASE_API_KEY=your_firebase_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
   VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   ```
3. Run the development build:
   ```bash
   npm run dev
   ```

### Server Setup
1. Navigate to `/jana-academy-server` and install dependencies:
   ```bash
   cd ../jana-academy-server
   npm install
   ```
2. Create a `.env` file inside `jana-academy-server`:
   ```env
   PORT=8000
   MONGO_URI=your_mongodb_connection_string
   NEWS_API=your_newsdata_api_key
   REDIS_USERNAME=your_redis_username
   REDIS_PASSWORD=your_redis_password
   REDIS_HOST=your_redis_host
   REDIS_PORT=6379
   FIREBASE_PROJECT_ID=jana-academy-web-2f5ae
   ```
3. Start the server:
   ```bash
   npm start
   ```

---

## 📜 Build & Verification Scripts

### Client Directory
```bash
npm run build      # Compiles TS modules and bundles files
npm run lint       # Runs ESLint code quality checks
npm run preview    # Runs local server for bundled files
```

### Server Directory
```bash
npm run build      # Runs TypeScript compiler
npm start          # Runs server application via Node
```

---

## 👥 Author
Developed and maintained with passion by [JACOBIAN01](https://github.com/JACOBIAN01).
