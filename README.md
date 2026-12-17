# CampusPulse — College Event Registration System

A full-stack academic and DevOps web application for discovering, managing, and registering for college events, featuring **Smart Event Matching** and an **Automatic FIFO Waitlist System**.

---

## Key Features

### Student Experience
- **Student Signup with Interests**: Students choose their interests (*Artificial Intelligence, Machine Learning, Web Development, Coding, Hackathons, Robotics, Sports, Cultural Activities, Entrepreneurship, Workshops*) during registration and can update them anytime.
- **Smart Event Match ("Recommended For You")**: Explainable interest-matching algorithm compares student interests against event `interestTags`, calculates a match percentage (`0%–100%`), sorts recommendations from highest to lowest match, and displays upcoming events as alternatives when no tags match.
- **Event Discovery & Details**: Search by keyword, filter by category/interest/availability, and view real-time seat occupancy and deadlines.
- **One-Click Registration & Unique Registration ID**: Generates a unique `REG-YYYY-XXXXXXXX` booking identifier while blocking duplicate registrations and expired deadlines.
- **Automatic FIFO Waitlist**: When an event reaches capacity, additional students enter a FIFO queue with live position tracking (`#1`, `#2`, etc.). When an enrolled student cancels, the earliest waiting student is **automatically promoted** to `CONFIRMED`.

### Administrator Experience
- **Admin Dashboard & Matching Analytics**: Track Total Events, Upcoming Events, Registered Students, Confirmed Bookings, Waitlisted Students, Available Seats, and event-wise Smart Match reach.
- **Event CRUD**: Create, edit, and delete events with poster previews, capacity validation, deadlines, and interest tags (increasing event capacity automatically promotes waiting students).
- **Registration Management**: Filter registrations by event, status (`CONFIRMED`, `WAITLISTED`, `CANCELLED`), or search by student/registration ID, and manage cancellations safely.

### Concurrency & Security
- Atomic MongoDB conditional updates (`$expr: { $lt: ['$confirmedCount', '$capacity'] }`) guarantee capacity is never exceeded under simultaneous registration requests.
- Partial unique compound index on `{ studentId, eventId }` for active statuses prevents duplicate registrations and duplicate waitlist entries even under race conditions.
- Passwords hashed with `bcryptjs`; JWT authentication and Role-Based Access Control (`student` / `admin`) protect all privileged endpoints.

---

## Technology Stack

| Layer | Technologies |
| --- | --- |
| **Frontend** | React 18, Vite, React Router v6, Tailwind CSS, Lucide Icons |
| **Backend** | Node.js, Express.js, Mongoose, JWT, bcryptjs |
| **Database** | MongoDB 7 |
| **Testing** | Jest, Supertest, MongoDB Memory Server |
| **DevOps & Cloud** | Git, GitHub, Docker, Docker Compose, Nginx, Jenkins, Docker Hub, AWS EC2 |

---

## System Architecture

```text
  [ Student / Admin Browser ]
               |
               v (HTTP :80 / :3000)
  [ Frontend Container (Nginx + React SPA) ]
               |
               | /api/* reverse proxy
               v (:5000)
  [ Backend Container (Node.js + Express REST API) ]
               |
               | Mongoose ODM (:27017)
               v
  [ MongoDB Container / MongoDB Atlas ]

  CI/CD Pipeline:
  GitHub Push -> Jenkins -> npm test (Jest + Supertest) -> Docker Build -> Docker Hub -> SSH Deploy to AWS EC2
```

---

## Project Structure

```text
DevOps Project/
├── backend/
│   ├── src/
│   │   ├── config/          # MongoDB connection
│   │   ├── constants/       # Standard interests & categories
│   │   ├── controllers/     # Auth, Event, Registration, Admin handlers
│   │   ├── middleware/      # JWT auth, RBAC, centralized error handler
│   │   ├── models/          # Mongoose schemas (User, Event, Registration)
│   │   ├── routes/          # Express route definitions
│   │   ├── services/        # Atomic registration, waitlist promotion & seeder
│   │   ├── utils/           # Smart Event Matching algorithm, JWT & ID generator
│   │   ├── app.js           # Express application
│   │   └── server.js        # HTTP server entry point
│   ├── scripts/seed.js      # Manual CLI database seeder
│   ├── tests/               # Jest + Supertest automated test suite
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/      # Navbar, EventCard, InterestSelector, StatusBadge, etc.
│   │   ├── context/         # AuthContext (JWT session & role state)
│   │   ├── pages/           # All 10 required Student, Public & Admin pages
│   │   ├── services/        # API fetch wrapper
│   │   └── utils/           # Date & status formatters
│   ├── nginx.conf           # SPA fallback & /api reverse proxy
│   ├── Dockerfile
│   └── package.json
├── deploy/ec2-setup.sh      # Ubuntu Docker bootstrap script for EC2
├── docs/
│   ├── AWS_EC2_DEPLOYMENT.md
│   └── JENKINS_CICD_GUIDE.md
├── docker-compose.yml       # Local full-stack Docker setup
├── docker-compose.prod.yml  # Production Docker Hub deployment compose file
├── Jenkinsfile              # Declarative CI/CD pipeline
└── .env.example             # Sample environment variables
```

---

## Prerequisites

- **Node.js** v20+ and **npm**
- **MongoDB** (local MongoDB Community Server, MongoDB Atlas, or Docker)
- **Docker & Docker Compose** (for containerized execution)
- **Git**

---

## Environment Configuration

1. Copy `.env.example` to `.env` in the project root (and/or `backend/.env` for local runs):

```cmd
copy .env.example .env
copy backend\.env.example backend\.env
```

2. Review and update `JWT_SECRET`, `MONGO_URI`, and `ADMIN_PASSWORD` in `backend\.env`.

> **Demo Accounts (when `AUTO_SEED=true` or `npm run seed` is executed):**
> - **Admin**: `admin@college.edu` / `Admin@123` (configurable via `.env`)
> - **Demo Student**: `student@college.edu` / `Student@123`

---

## Local Development Setup (Windows CMD Commands)

### 1. Install Dependencies

```cmd
cd backend
npm install
cd ..\frontend
npm install
cd ..
```

### 2. Run Automated Tests (Backend Jest + Supertest)

```cmd
cd backend
npm test
```

### 3. Seed Sample Events & Accounts (Optional, requires MongoDB running)

```cmd
cd backend
npm run seed
```

### 4. Start Backend & Frontend Servers

Open **Terminal 1 (Backend)**:
```cmd
cd backend
npm run dev
```
Backend API runs at `http://localhost:5000` (health check: `http://localhost:5000/api/health`).

Open **Terminal 2 (Frontend)**:
```cmd
cd frontend
npm run dev
```
Frontend runs at `http://localhost:5173` (Vite automatically proxies `/api` requests to `localhost:5000`).

---

## Running with Docker & Docker Compose

Build and run MongoDB, Backend, and Frontend containers together:

```cmd
docker compose up --build -d
```

Check container status and logs:
```cmd
docker compose ps
docker compose logs -f backend
```

Access the application:
- **Web App**: `http://localhost:3000`
- **Backend Health API**: `http://localhost:5000/api/health`

Stop containers:
```cmd
docker compose down
```

*(Add `-v` to `docker compose down -v` only if you want to wipe the MongoDB volume.)*

---

## Git & GitHub Workflow

```cmd
git status
git add .
git commit -m "Implement College Event Registration System with Smart Match & Auto Waitlist"
git branch -M main
git remote add origin https://github.com/<your-username>/<your-repo-name>.git
git push -u origin main
```

---

## CI/CD Pipeline (Jenkins -> Docker Hub -> AWS EC2)

1. Push code to GitHub (`main` branch).
2. Jenkins triggers the pipeline defined in `Jenkinsfile`:
   - Pulls source code from GitHub.
   - Installs backend and frontend dependencies.
   - Runs **Jest + Supertest** automated tests (`npm test`). **Pipeline halts immediately if any test fails.**
   - Verifies Vite production build (`npm run build`).
   - Builds Docker images for backend and frontend.
   - Pushes images to Docker Hub using Jenkins credentials (`dockerhub-credentials`).
   - Connects to AWS EC2 over SSH (`ec2-ssh-key`), pulls the latest images, and restarts containers using `docker-compose.prod.yml`.

Detailed step-by-step instructions are available in:
- [Jenkins CI/CD Guide](docs/JENKINS_CICD_GUIDE.md)
- [AWS EC2 Deployment Guide](docs/AWS_EC2_DEPLOYMENT.md)

---

## Smart Event Match & Auto Waitlist Summary

1. **Matching Algorithm (`backend/src/utils/matching.js`)**:
   - Normalizes student interests and event `interestTags` case-insensitively.
   - Computes `matchPercentage = Math.round((matchedTagsCount / totalEventTags) * 100)`.
   - Ranks matched events from highest to lowest `matchPercentage` (ties broken by matched tag count, then soonest date).
   - Displays upcoming campus events as alternatives if zero tags match.
2. **Automatic FIFO Waitlist (`backend/src/services/registrationService.js`)**:
   - Uses atomic `Event.findOneAndUpdate` with `$expr: { $lt: ['$confirmedCount', '$capacity'] }` to prevent overbooking under concurrent requests.
   - Places overflow students in `WAITLISTED` status ordered by `(registrationDate, _id)`.
   - Cancelling a `CONFIRMED` booking atomically promotes the earliest `WAITLISTED` student to `CONFIRMED` and keeps seat availability synchronized.
