## 1. Product Overview
AxiomEye is a hackathon-ready media forensics platform to detect and explain potential manipulation in images, videos, and audio.
- Helps analysts and journalists verify authenticity and produce shareable forensic reports
- Focuses on fast analysis, clear evidence, and reproducible results

## 2. Core Features

### 2.1 User Roles (if applicable)
| Role | Registration Method | Core Permissions |
|------|---------------------|------------------|
| Analyst | No-auth (hackathon) | Upload media, run analysis, export reports |

### 2.2 Feature Module
1. **Dashboard**: upload media, recent cases, quick start
2. **Case details**: evidence timeline, model outputs, metadata, annotations
3. **Report export**: generate a shareable PDF/JSON report bundle

### 2.3 Page Details
| Page Name | Module Name | Feature description |
|-----------|-------------|---------------------|
| Dashboard | Upload panel | Drag/drop, file type validation, size limits, queue submission |
| Dashboard | Recent cases | List with status, timestamps, and tags |
| Case details | Overview | Media preview + summary verdict + confidence |
| Case details | Evidence tabs | EXIF/metadata, error level analysis (image), spectrogram (audio), frame anomaly flags (video) |
| Case details | Jobs | Celery job status + logs (safe, non-sensitive) |
| Report export | Report builder | Select evidence sections, export PDF + JSON |

## 3. Core Process
User flow:
- Upload media → create a case → start analysis job(s) → review evidence outputs → add notes → export report

```mermaid
flowchart TD
  A["Upload media"] --> B["Create case"]
  B --> C["Dispatch analysis jobs"]
  C --> D["Compute forensics signals"]
  D --> E["Persist artifacts"]
  E --> F["Review evidence"]
  F --> G["Export report"]
```

## 4. User Interface Design
### 4.1 Design Style
- Theme: dark, investigative/editorial aesthetic
- Primary color: deep slate; accent: neon-cyan for evidence highlights; warning: amber/red for suspicious signals
- Typography: readable mono accents for hashes/metadata; clean body for narrative
- Layout: left nav, case-centric workspace, tabbed evidence panels, right-side summary drawer

### 4.2 Page Design Overview
| Page Name | Module Name | UI Elements |
|-----------|-------------|-------------|
| Dashboard | Upload panel | Drag/drop zone, supported formats, progress + queue status |
| Case details | Evidence tabs | Charts, heatmaps, metadata tables, thumbnails, frame strip |
| Report export | Builder | Checklist of sections, preview, export buttons |

### 4.3 Responsiveness
Desktop-first; tablet supported; on mobile show read-only report view and simplified case list.
