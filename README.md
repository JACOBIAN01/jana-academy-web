# Jana Academy Web

A modern full-stack web platform for Jana Academy, built to bring the academy's learning community, quiz culture, news updates, and user experience into one responsive digital space.

## Overview

Jana Academy Web is a React and Express based application with secure Google authentication, user role synchronization, live news content, and dedicated sections for Jana Academy quiz achievements. The platform is designed as a foundation for a future education and community portal with online quizzes, dashboards, event updates, and learning resources.

## Features

- Google Sign-In authentication using Firebase
- Protected home and profile experience for signed-in users
- User profile page with name, email, profile photo, join date, last sign-in date, and role
- Backend user synchronization with MongoDB
- Role support for `Super_Admin`, `Admin`, and `User`
- Dynamic news feed powered by NewsData API
- Redis caching for news API responses
- Jana Academy Quiz Premier League results showcase
- Yearly quiz session final results archive
- Responsive UI built with React, Tailwind CSS, Material UI, Lucide icons, and Framer Motion
- Loading skeletons and profile loading states for a smoother user experience

## Future Features

- Admin dashboard for managing users, roles, news, and quiz results
- Online quiz participation system
- Real-time leaderboard and ranking system
- Event registration and notification system
- Learning resources and digital library
- Community announcements and discussion portal
- Certificate generation for quiz winners and participants
- Analytics dashboard for admins and organizers

## Tech Stack

### Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- Material UI
- Framer Motion
- Firebase Authentication
- React Router

### Backend

- Node.js
- Express.js
- MongoDB
- Mongoose
- Redis
- NewsData API

## Project Structure

```text
jana-academy-web/
|-- jana-academy-client/   # React frontend
`-- jana-academy-server/   # Express backend
```

## Getting Started

### Prerequisites

- Node.js
- npm
- MongoDB database
- Redis database
- Firebase project
- NewsData API key

### Clone the Repository

```bash
git clone https://github.com/JACOBIAN01/jana-academy-web.git
cd jana-academy-web
```

### Frontend Setup

```bash
cd jana-academy-client
npm install
npm run dev
```

Create a `.env` file inside `jana-academy-client`:

```env
VITE_API_URL=http://localhost:8000
VITE_FIREBASE_API_KEY=your_firebase_api_key
VITE_FIREBASE_AUTH_DOMAIN=your_firebase_auth_domain
VITE_FIREBASE_PROJECT_ID=your_firebase_project_id
VITE_FIREBASE_STORAGE_BUCKET=your_firebase_storage_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=your_firebase_messaging_sender_id
VITE_FIREBASE_APP_ID=your_firebase_app_id
VITE_FIREBASE_MEASUREMENT_ID=your_firebase_measurement_id
```

### Backend Setup

```bash
cd jana-academy-server
npm install
npm start
```

Create a `.env` file inside `jana-academy-server`:

```env
PORT=8000
MONGO_URI=your_mongodb_connection_string
NEWS_API=your_newsdata_api_key
REDIS_USERNAME=your_redis_username
REDIS_PASSWORD=your_redis_password
REDIS_HOST=your_redis_host
REDIS_PORT=6379
```

## API Routes

| Method | Route | Description |
| --- | --- | --- |
| `GET` | `/api/v1/news` | Fetches latest Kolkata-related news and caches the result in Redis |
| `POST` | `/api/v1/users/sync` | Syncs Firebase user details with MongoDB and returns the user's role |

## Scripts

### Client

```bash
npm run dev
npm run build
npm run lint
npm run preview
```

### Server

```bash
npm start
npm run build
```

## LinkedIn Project Description

Jana Academy Web is a full-stack education and quiz community platform that connects users with academy updates, secure profiles, live news, and quiz achievement archives. It is built as a scalable digital foundation for online quizzes, learning resources, event management, and community engagement.

## Author

Built by [JACOBIAN01](https://github.com/JACOBIAN01).
