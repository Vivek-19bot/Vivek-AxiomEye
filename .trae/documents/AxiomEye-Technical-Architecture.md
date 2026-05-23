## 1. Architecture Design

```mermaid
flowchart TB
  U["User (Browser)"] --> FE["Frontend (React + Tailwind + Redux Toolkit)"]
  FE --> API["Backend API (FastAPI)"]
  API --> Q["Task Queue (Celery)"]
  Q --> W["Workers (PyTorch inference + forensics tools)"]
  API --> FS["Artifact Store (Local filesystem)"]
  API --> DB["DB (SQLite for hackathon)"]
  W --> FS
  W --> DB
```

## 2. Technology Description
- Frontend: React@18 + tailwindcss@3 + @reduxjs/toolkit + react-redux
- Initialization Tool: Vite (React)
- Backend: Python@3.11 + FastAPI + Uvicorn
- Async jobs: Celery + Redis (recommended) or in-memory broker for local-only demos
- ML/forensics: PyTorch (+ torchvision/torchaudio as needed)
- Persistence: SQLite (cases, job status, artifact index) + local filesystem for large artifacts

## 3. Route Definitions
| Route | Purpose |
|-------|---------|
| / | Dashboard (upload + recent cases) |
| /cases/:caseId | Case details (evidence tabs) |
| /cases/:caseId/report | Report export builder |

## 4. API Definitions (if backend exists)
Base URL: /api

Core entities:
- Case: uploaded media + analysis status
- Artifact: derived outputs (heatmaps, metadata JSON, thumbnails)

Endpoints:
- POST /api/cases
- GET /api/cases
- GET /api/cases/{case_id}
- POST /api/cases/{case_id}/analyze
- GET /api/cases/{case_id}/artifacts
- GET /api/jobs/{job_id}
- POST /api/cases/{case_id}/report

## 5. Server Architecture Diagram (if backend exists)

```mermaid
flowchart LR
  R["Router (FastAPI)"] --> C["Controller (APIRouter handlers)"]
  C --> S["Service (CaseService, JobService)"]
  S --> REPO["Repository (SQLite access)"]
  S --> STORE["ArtifactStore (filesystem)"]
  S --> Q["Celery dispatch"]
  REPO --> DB["SQLite"]
  STORE --> FS["Filesystem"]
```

## 6. Data Model (if applicable)
### 6.1 Data Model Definition

```mermaid
erDiagram
  CASE ||--o{ JOB : has
  CASE ||--o{ ARTIFACT : produces
  CASE {
    string id
    string filename
    string media_type
    string created_at
    string status
  }
  JOB {
    string id
    string case_id
    string task_name
    string status
    string created_at
    string finished_at
  }
  ARTIFACT {
    string id
    string case_id
    string kind
    string path
    string created_at
  }
```

### 6.2 Data Definition Language
SQLite tables:
- cases(id TEXT PRIMARY KEY, filename TEXT, media_type TEXT, status TEXT, created_at TEXT)
- jobs(id TEXT PRIMARY KEY, case_id TEXT, task_name TEXT, status TEXT, created_at TEXT, finished_at TEXT)
- artifacts(id TEXT PRIMARY KEY, case_id TEXT, kind TEXT, path TEXT, created_at TEXT)
