# TaskFlow — Automated Full-Stack CI/CD Pipeline

[![CI Pipeline](https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker/actions/workflows/ci.yml/badge.svg)](https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker/actions/workflows/ci.yml)

A containerized full-stack Task Management web application (React, Node.js, Express, MongoDB) wired to an automated **GitHub Actions CI pipeline** with **ESLint**, **Jest + Supertest**, **Docker multi-stage builds**, and **Trivy container vulnerability scanning**. Includes optional **AWS ECS Fargate** deployment definitions using **GitHub OIDC** and **Terraform** (kept unprovisioned so the project runs at ₹0 cost).

## Features

- **Authentication & Authorization:** User registration, login, bcrypt password hashing, JWT authentication, protected React routes, and rate-limited auth endpoints.
- **Task Management:** Create, read, update, delete, search, prioritize (`low` / `medium` / `high`), toggle status (`pending` / `completed`), and filter tasks with strict per-user isolation in MongoDB.
- **Containerized Stack:** Multi-stage React + Nginx frontend (SPA routing + `/api/` reverse proxy), hardened non-root Node.js 24 Alpine backend (runtime package managers stripped), and MongoDB 7 with persistent volumes.
- **Automated CI & Security Gate:** Every push or PR to `main` runs linting, automated backend integration tests (`mongodb-memory-server`), Vite production build verification, Docker image builds, and Trivy `CRITICAL` vulnerability scanning.

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| Frontend | React 18, Vite, React Router, Axios, Nginx |
| Backend | Node.js 24, Express, MongoDB 7, Mongoose 9, JWT, bcryptjs, Helmet, CORS, express-rate-limit |
| Testing & Quality | Jest, Supertest, MongoDB Memory Server, ESLint |
| DevOps & Security | Docker, Docker Compose, GitHub Actions, Trivy, GitHub OIDC (optional), Terraform + AWS ECS/ECR/ALB (optional) |

## Architecture

```mermaid
flowchart LR
    User["Browser"] --> Frontend["Frontend Container (Nginx :80 -> :5173)"]
    Frontend -->|"/api/*"| Backend["Backend Container (Node.js 24 / Express :5000)"]
    Backend --> Mongo["MongoDB 7 (Docker Volume)"]
```

## CI Pipeline Flow

```mermaid
flowchart TD
    Push["Push / PR to main"] --> BackendCI["backend-ci: npm ci, ESLint, Jest + Supertest"]
    Push --> FrontendCI["frontend-ci: npm ci, ESLint, Vite Build"]
    BackendCI --> DockerTrivy["docker-and-trivy: Docker Build & Trivy Scan"]
    FrontendCI --> DockerTrivy
    DockerTrivy -->|"CRITICAL CVE found"| Block["Pipeline Fails (Blocked)"]
    DockerTrivy -->|"0 fixable CRITICAL CVEs"| Pass["CI Passed"]
```

## Run Locally (₹0 Cost)

### Prerequisites
- Docker Desktop (running)
- Node.js 20+ (only if running tests outside Docker)

### Start the Full Stack
```bash
git clone [https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker.git](https://github.com/Garv2194/Automated-Full-Stack-CI-CD-Pipeline-with-Docker.git)
cd Automated-Full-Stack-CI-CD-Pipeline-with-Docker
docker compose up --build
```

- **Frontend:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000`
- **Health Check:** `http://localhost:5000/api/health`

### Run Backend Tests & Linting
```bash
cd backend
npm install
npm run lint
npm test
```

### Stop Containers
```bash
docker compose down
```
*(Add `-v` to wipe the local MongoDB volume.)*

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| GET | `/api/health` | No | Service status & MongoDB connectivity |
| POST | `/api/auth/register` | No | Register a new user |
| POST | `/api/auth/login` | No | Authenticate and receive JWT |
| GET | `/api/auth/profile` | Bearer JWT | Fetch current user profile |
| POST | `/api/tasks` | Bearer JWT | Create a task |
| GET | `/api/tasks` | Bearer JWT | List current user's tasks (`?status=`, `?search=`) |
| GET | `/api/tasks/:id` | Bearer JWT | Fetch a single task owned by user |
| PUT | `/api/tasks/:id` | Bearer JWT | Update task fields |
| PATCH | `/api/tasks/:id/status` | Bearer JWT | Toggle `pending` / `completed` |
| DELETE | `/api/tasks/:id` | Bearer JWT | Delete a task owned by user |

## Cost Breakdown

| Service | Purpose | Cost |
| :--- | :--- | :--- |
| Docker Desktop / Compose | Local containers & MongoDB 7 | Free |
| GitHub Actions | Automated CI pipeline | Free tier allowance |
| Trivy | Container vulnerability scanning | Free / open source |
| AWS ECS Fargate + ALB + ECR (optional) | Cloud deployment via Terraform & OIDC | Paid — **not provisioned** |

## CI/CD Pipeline Testing

This section verifies automated GitHub Actions execution.

Every push to the main branch triggers:
- Automated backend testing
- Automated frontend validation
- Docker image building
- Trivy security scanning