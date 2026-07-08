# Trainer Management & Curriculum Automation System

A comprehensive platform for managing trainers, students, courses, and curriculum automation with role-based access control.

## Tech Stack

- **Frontend:** Next.js 15, React 19, TypeScript, Tailwind CSS, Radix UI
- **Backend:** NestJS 10, TypeScript, Prisma ORM
- **Database:** PostgreSQL 16
- **Authentication:** JWT with access/refresh tokens
- **API Documentation:** Swagger (OpenAPI)
- **Containerization:** Docker & Docker Compose

## Features

- Role-based access (Admin, Trainer, Student, Guest)
- Trainer management (CRUD, assignments, schedules)
- Course & curriculum management
- Attendance tracking with reports
- Grade management and transcripts
- CSV/Excel/PDF export
- Activity logging
- Responsive UI with dark/light mode

## Prerequisites

- Node.js 20+
- Docker & Docker Compose (recommended)
- PostgreSQL 16 (for manual setup)

## Quick Start (Docker)

```bash
# 1. Clone the repository
git clone <repo-url> && cd trainer-management

# 2. Copy environment file
cp .env.example .env

# 3. Start all services
docker-compose up -d --build

# 4. Run database migrations and seed
docker-compose exec backend npx prisma migrate deploy
docker-compose exec backend npx ts-node prisma/seed.ts

# 5. Access the application
#    Backend API:   http://localhost:4000/api
#    Swagger Docs:  http://localhost:4000/api/docs
#    Frontend:      http://localhost:3000
```

## Manual Development Setup

### Backend
```bash
cd backend
npm install
npx prisma migrate dev
npx ts-node prisma/seed.ts
npm run start:dev
```

### Frontend
```bash
cd frontend
npm install
npm run dev
```

## Default Credentials

| Role    | Email               | Password    |
|---------|---------------------|-------------|
| Admin   | admin@school.com    | Admin@123   |
| Trainer | trainer@school.com  | Trainer@123 |

## API Documentation

Once the backend is running, interactive Swagger documentation is available at:

```
http://localhost:4000/api/docs
```

## Architecture Overview

```
┌─────────────┐     ┌─────────────┐     ┌──────────┐
│   Frontend   │────▶│   Backend    │────▶│ PostgreSQL │
│  Next.js 15  │     │  NestJS 10   │     │    16     │
│  :3000       │◀────│  :4000       │◀────│  :5432    │
└─────────────┘     └─────────────┘     └──────────┘
                           │
                    ┌──────┴──────┐
                    │   Swagger   │
                    │  /api/docs  │
                    └─────────────┘
```

- **Frontend** consumes REST API via Axios with React Query
- **Backend** uses Prisma ORM for database access
- **Auth** uses JWT tokens stored in HTTP-only cookies
- **File exports** generate on-the-fly (CSV, Excel, PDF)

## Deployment

### Docker Production

```bash
# Build and start in detached mode
docker-compose -f docker-compose.yml up -d --build

# Check logs
docker-compose logs -f backend
docker-compose logs -f frontend

# Stop services
docker-compose down

# Remove volumes (destroys data)
docker-compose down -v
```

### Environment Variables

| Variable               | Description                  | Default                        |
|------------------------|------------------------------|--------------------------------|
| `DATABASE_URL`         | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/trainer_management` |
| `JWT_SECRET`           | JWT signing secret           | `super-secret-jwt-key-2026`    |
| `JWT_REFRESH_SECRET`   | JWT refresh signing secret   | `super-secret-refresh-key-2026`|
| `JWT_EXPIRES_IN`       | Access token expiry          | `15m`                          |
| `JWT_REFRESH_EXPIRES_IN` | Refresh token expiry       | `7d`                           |
| `PORT`                 | Backend server port          | `4000`                         |
| `FRONTEND_URL`         | Frontend URL for CORS        | `http://localhost:3000`        |
| `NEXT_PUBLIC_API_URL`  | API URL for frontend         | `http://localhost:4000/api`    |
