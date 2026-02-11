# Accessible Games Hub & Ludo

## Project Structure
- `frontend/`: Next.js 14 application (React, TypeScript).
- `backend/`: FastAPI application with Socket.IO.
- `uv`: Python package manager.

## Setup

1. **Backend**:
   ```bash
   uv sync
   ```

2. **Frontend**:
   ```bash
   cd frontend
   npm install
   ```

## Running the Application

### Option 1: Separate Terminals (Recommended)

**Backend**:
```bash
uv run uvicorn backend.main:socket_app --reload --port 8000
```

**Frontend**:
```bash
cd frontend
npm run dev
```

Visit `http://localhost:3000`. API requests to `/api` are proxied to port 8000.