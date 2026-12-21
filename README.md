# TaskFlow [![CI Pipeline](https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker/actions/workflows/ci.yml/badge.svg)](https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker/actions/workflows/ci.yml)

A full-stack MERN task management app with Docker containerization and an automated GitHub Actions CI pipeline (tests, Docker builds, and Trivy security scanning).

## Tech Stack

- **Frontend:** React, Vite 5, Nginx (`stable-alpine-slim`)
- **Backend:** Node.js (`24-alpine`), Express, Mongoose 9
- **Database:** MongoDB 7
- **Testing & Linting:** Jest, Supertest, ESLint
- **CI & Security:** GitHub Actions, Docker, Trivy (`v0.36.0`)

## Features

- User registration, login, and profile auth
- Create, filter, search, move status, and delete tasks
- Overview dashboard with progress chart, activity heatmap, summary counts, and 4-column Kanban board (`To-do`, `In progress`, `Review`, `Done`)
- Tasks table, Calendar date grouping, Reports breakdown, and Settings/health diagnostics
- Automated CI checks on push to `main` (lint, tests, production build, Docker build, Trivy scan)

## Screenshots

<!-- Upload your screenshots to docs/screenshots/ (or drag and drop them directly into GitHub's README editor) and uncomment the lines below. -->

### Login / Register
<!-- ![Login Screen](docs/screenshots/auth.png) -->
<img width="1915" height="868" alt="Screenshot 2026-12-22 035820" src="https://github.com/user-attachments/assets/95c86b71-9eea-4fd9-9be2-2b5300c746b1" />

### Overview Dashboard
<!-- ![Dashboard Overview](docs/screenshots/dashboard.png) -->
<img width="1917" height="862" alt="image" src="https://github.com/user-attachments/assets/918093d2-c7ba-405d-90d9-7d319e9dcb30" />

### Tasks / Reports View
<!-- ![Tasks Table](docs/screenshots/tasks.png) -->
<img width="1917" height="862" alt="image" src="https://github.com/user-attachments/assets/9ad60427-d22f-42d5-813f-122773218b2b" />

## Project Structure

```text
.
├── .github/workflows/ci.yml   # GitHub Actions CI + Trivy scan
├── backend/                   # Express API, Mongoose models, Jest tests, Dockerfile
├── frontend/                  # React + Vite app, Nginx config, Dockerfile
└── docker-compose.yml         # Runs MongoDB, backend, and frontend together
```

## Getting Started

### Prerequisites

- [Git](https://git-scm.com/)
- [Docker Desktop](https://www.docker.com/products/docker-desktop/) (for Option 1)
- OR [Node.js](https://nodejs.org/) (v24 recommended) + MongoDB (for Option 2)

### 1. Clone the repository

```bash
git clone [https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker.git](https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker.git)
cd Automated-Full-Stack-CI-CD-Pipeline-with-Docker
```

If the repo includes a `.env.example` file, copy it to `.env` and fill in your values (for example, your database URI and JWT secret):

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

---

### Option 1: Run with Docker Compose (Recommended)

Make sure Docker Desktop is running, then build and start all services:

```bash
docker compose up --build
```

In a second terminal, check which host port the frontend is mapped to:

```bash
docker compose ps
```

Open `http://localhost:<frontend-port>` from the `PORTS` column in your browser.
Check backend health at `http://localhost:<frontend-port>/api/health`.

To stop the containers:

```bash
docker compose down
```

*(Add `-v` to wipe the local MongoDB container volume and start fresh.)*

---

### Option 2: Run Locally (Without Docker)

Make sure MongoDB is running and your backend `.env` is configured.

**Start the backend (Terminal 1):**

Check `backend/package.json` under `"scripts"` to see whether it uses `dev` or `start`, then run:

```bash
cd backend
npm install
npm run dev    # or: npm start
```

**Start the frontend (Terminal 2):**

```bash
cd frontend
npm install
npm run dev
```

Open the local URL Vite prints in your terminal (usually `http://localhost:5173`).

> By default the frontend sends API requests to `/api`. If your backend runs on a separate port without a proxy configured, set `VITE_API_URL` in `frontend/.env` to your backend API URL (for example, `http://localhost:<backend-port>/api`).

---

## Running Checks Locally

```bash
# Backend
cd backend
npm run lint
npm test

# Frontend
cd frontend
npm run lint
npm run build
```

## API Endpoints

| Method | Endpoint | Description | Auth |
| --- | --- | --- | --- |
| `GET` | `/api/health` | API and MongoDB status | No |
| `POST` | `/api/auth/register` | Register a new user | No |
| `POST` | `/api/auth/login` | Log in and receive token | No |
| `GET` | `/api/auth/profile` | Get logged-in user profile | Yes |
| `GET` | `/api/tasks` | List all tasks | Yes |
| `POST` | `/api/tasks` | Create a new task | Yes |
| `PATCH` | `/api/tasks/:id/status` | Update a task's status | Yes |
| `DELETE` | `/api/tasks/:id` | Delete a task | Yes |

## CI Pipeline

Every push to `main` runs `.github/workflows/ci.yml`:

1. **`backend-ci`** — runs backend linting and tests.
2. **`frontend-ci`** — runs frontend linting and production build.
3. **`docker-and-trivy`** — builds both Docker images and scans them with Trivy (`aquasecurity/trivy-action@v0.36.0`), failing the run if fixable `CRITICAL` vulnerabilities are found.

Cloud deployment (such as AWS) is intentionally left out to keep the project at zero cost.
