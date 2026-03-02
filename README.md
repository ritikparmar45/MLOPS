# AI-Powered Worker Productivity Dashboard

> A full-stack MERN application that ingests AI camera events from a factory floor, computes productivity metrics, and visualises them in a real-time dashboard.

---

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Docker Compose                        │
│                                                         │
│  ┌──────────────┐    ┌──────────────┐   ┌───────────┐  │
│  │   Frontend   │───▶│   Backend    │──▶│  MongoDB  │  │
│  │  React/Vite  │    │  Express.js  │   │   (7.x)   │  │
│  │  Port 5173   │    │  Port 5000   │   │ Port 27017│  │
│  └──────────────┘    └──────────────┘   └───────────┘  │
└─────────────────────────────────────────────────────────┘

AI Cameras ──POST /api/events──▶ Backend ──store──▶ MongoDB
Dashboard  ──GET  /api/metrics──▶ Backend ──query──▶ MongoDB
```

**MVC Pattern:**
```
backend/
├── models/        # Mongoose schemas (Worker, Workstation, Event)
├── controllers/   # HTTP layer — validates, calls service, returns JSON
├── services/      # Business logic — metric calculations
├── routes/        # Express routers
├── config/        # DB connection
└── utils/         # Hash, validators, error handler
```

---

## Database Schema

### Worker
| Field      | Type   | Notes               |
|------------|--------|---------------------|
| worker_id  | String | Unique, e.g. "W1"   |
| name       | String | Full name            |

### Workstation
| Field      | Type   | Notes               |
|------------|--------|---------------------|
| station_id | String | Unique, e.g. "S1"   |
| name       | String | Station description  |

### Event
| Field          | Type   | Notes                                      |
|----------------|--------|--------------------------------------------|
| timestamp      | Date   | Original camera timestamp (indexed)        |
| worker_id      | String | FK → Worker (indexed)                      |
| workstation_id | String | FK → Workstation (indexed)                 |
| event_type     | Enum   | working \| idle \| absent \| product_count |
| confidence     | Number | 0.0 – 1.0 (AI model score)                 |
| count          | Number | Units produced (product_count events only) |
| event_hash     | String | SHA-256 unique dedup key                   |

**Indexes:** `timestamp`, `worker_id`, `workstation_id`, compound `(worker_id, timestamp)`, compound `(workstation_id, timestamp)`.

---

## Metric Formulas

### Worker-Level
| Metric | Formula |
|--------|---------|
| `total_active_time` | Σ duration of `working` events |
| `total_idle_time` | Σ duration of `idle` events |
| `utilization_%` | `(active_ms / shift_ms) × 100` |
| `total_units_produced` | Σ `count` of `product_count` events |
| `units_per_hour` | `units / active_hours` |

### Workstation-Level
| Metric | Formula |
|--------|---------|
| `occupancy_time` | Σ duration of `working` events at station |
| `utilization_%` | `(occupancy_ms / shift_ms) × 100` |
| `total_units_produced` | Σ `count` of `product_count` events at station |
| `throughput_rate` | `units / occupancy_hours` |

### Factory-Level
| Metric | Formula |
|--------|---------|
| `total_productive_time` | Σ all workers' active time |
| `total_production_count` | Σ all stations' units produced |
| `avg_production_rate` | Mean of all workers' `units_per_hour` |
| `avg_utilization` | Mean of all workers' `utilization_%` |

---

## Assumptions

1. **Shift length = 8 hours** (configurable via `SHIFT_DURATION_HOURS` env var).
2. The duration of an event state = time until the next event (sorted by timestamp).
3. If no next event exists, the state is assumed to last until shift end.
4. `product_count` events are instantaneous — their duration is NOT added to active time.
5. Events can arrive out of order; the service always sorts by timestamp before calculating durations.
6. Each worker is assigned to one primary and one secondary station per seed run.

---

## API Reference

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/events` | Ingest an AI camera event |
| GET | `/api/events` | List events (with filters) |
| POST | `/api/seed` | Seed 6 workers, 6 stations, and sample events |
| GET | `/api/metrics/workers` | All worker metrics |
| GET | `/api/metrics/workers/:id` | Single worker metrics |
| GET | `/api/metrics/workstations` | All workstation metrics |
| GET | `/api/metrics/workstations/:id` | Single workstation metrics |
| GET | `/api/metrics/factory` | Factory-level aggregate metrics |
| GET | `/api/health` | Health check |

---

## Running with Docker

```bash
# Build and start all services
docker compose up --build

# Backend:   http://localhost:5000
# Frontend:  http://localhost:5173
# MongoDB:   localhost:27017

# Seed sample data (first time or refresh)
curl -X POST http://localhost:5000/api/seed
```

## Running Locally (without Docker)

```bash
# 1. Start MongoDB locally (default port 27017)

# 2. Backend
cd backend
cp .env.example .env      # update MONGO_URI if needed
npm install
npm run dev               # nodemon on port 5000

# 3. Frontend (new terminal)
cd frontend
npm install
npm run dev               # Vite on port 5173
```

---

## System Design

### Duplicate Events
- A SHA-256 hash of `timestamp + worker_id + workstation_id + event_type` is computed before insertion.
- If the hash already exists in MongoDB (unique index), the event is rejected with HTTP 409.
- This guarantees idempotent ingestion — safe to retry.

### Out-of-Order Timestamps
- Events are stored with their original `timestamp` from the camera.
- Metrics service always fetches events sorted by `{ worker_id: 1, timestamp: 1 }` before computing durations.
- No ordering assumptions are made at ingestion time.

### Intermittent Connectivity (Retry Concept)
- Camera clients should retry failed POSTs with exponential backoff.
- Because ingestion is idempotent (hash-based), retries are safe.
- A message queue (Kafka / RabbitMQ) between cameras and the API would buffer events during outages in production.

---

## Scaling Strategy

| Scale | Strategy |
|-------|----------|
| 6 cameras | Single Node.js + Single MongoDB node (current setup) |
| 50 cameras | Add a load balancer (Nginx), increase Node.js workers (PM2 cluster mode) |
| 100+ cameras | Introduce a message queue (Kafka topics per station). Decouple ingestion workers from API. Use MongoDB sharding by `worker_id`. |
| Multi-site | MongoDB Atlas multi-region replica sets. Regional API clusters behind a global CDN. Central analytics warehouse (BigQuery / Snowflake) for cross-site reporting. |

**Database Scaling:**
- Add TTL index on `timestamp` to auto-expire events older than N days.
- Use MongoDB aggregation pipelines with `$group` for efficient metric computation at scale.
- Consider pre-computing and caching metrics (Redis) on a schedule for read-heavy dashboards.

---

## MLOps Lifecycle

### 1. Data Collection
AI cameras send structured events → ingested and stored in MongoDB → forms the training/monitoring dataset.

### 2. Model Versioning Strategy
- Tag each event with the `model_version` that produced it (add field to Event schema).
- Store model artifacts in an object store (S3 / GCS) with versioned paths: `models/v1.2/worker_detection.onnx`.
- Track model registry metadata (version, accuracy, training date) in a separate `ModelVersion` collection.

### 3. Model Drift Detection
- Monitor the **confidence score distribution** of events per camera over a rolling 24h window.
- Baseline: confidence ≥ 0.85 on average (established during model validation).
- **Drift alert**: if the rolling average confidence drops below **0.70**, flag the camera + model version.
- Also monitor prediction stability: sudden spike in `idle` or `absent` events may indicate visual drift (lighting change, occlusion).

### 4. Retraining Trigger
Retraining is triggered automatically when:
- Average confidence < 0.70 over a 24h window for any camera, OR
- Human reviewer marks > 5% of sampled events as incorrect, OR
- A scheduled monthly retraining pipeline runs.

**Retraining Pipeline:**
```
Trigger → Snapshot event data → Label anomalies →
Train new model (GPU cluster) → Evaluate on holdout →
A/B test (shadow mode) → Promote if metrics improve →
Deploy new model to cameras → Archive old version
```

### 5. Tradeoffs
| Decision | Chosen | Alternative | Reason |
|----------|--------|-------------|--------|
| Duration calc | Time between events | Fixed intervals | More accurate, adapts to real schedules |
| Deduplication | SHA-256 hash | UUID from camera | Hash is deterministic — no camera changes needed |
| Metrics on-demand | Compute at query time | Pre-aggregate with cron | Simpler, OK for 6 workers; cron needed at scale |
| Shift end assumption | start + 8h | Explicit clock-out event | No camera trigger for shift end exists |
