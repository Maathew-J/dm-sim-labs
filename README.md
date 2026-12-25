# DM Sim Labs

Full-stack digital marketing simulation and learning platform. The React/Vite frontend is in [`client/`](./client), and the Express REST API is in [`src/`](./src). The API uses SQLite through Node's built-in `node:sqlite` module.

## Install

```powershell
npm.cmd install
npm.cmd --prefix client install
```

## Run in development

To serve the built frontend and API together from one origin:

```powershell
npm.cmd run build:frontend
npm.cmd start
```

Open `http://localhost:5000`. The API remains available under `/api`.

For frontend hot reload, run the API and Vite separately:

Start the API in one terminal:

```powershell
npm.cmd run dev
```

Start the frontend in a second terminal:

```powershell
npm.cmd run dev:frontend
```

Open the frontend at `http://localhost:5173`. Vite proxies `/api` requests to the API at `http://localhost:5000`.
For a separately hosted frontend, set `VITE_API_BASE_URL` to the backend's `/api` URL when building, and allow the frontend origin in the backend's comma-separated `CORS_ORIGIN`.

The API reads [`.env`](./.env), creates the database from [`src/db/schema.sql`](./src/db/schema.sql), and seeds demo data automatically when the database is empty. The student demo account has 25 sample ads across all seven ad formats; missing sample ads are added safely on startup without duplicating existing records.
Sign in with the student demo account below to see sample campaigns, ads, keywords, audiences, performance charts, wallet transactions, and learning content.

Campaign location targeting is restricted to India and uses cascading state/union-territory and district selectors. Simulation wallet balances and budget displays use Indian rupees (INR); existing numeric balances are retained.

Simulation ticks run only for active campaigns with active ads and available virtual budget. Each tick uses campaign type, keyword quality/bids, and the configured market/conversion factors to calculate controlled educational impressions, clicks, spend, and conversions. Daily and lifetime campaign budgets, unreserved wallet balance, and the wallet daily spend cap are enforced. No real Google Ads auctions, ad services, or payments are involved.

## Production frontend build

```powershell
npm.cmd run build:frontend
```

## Backend integration tests

```powershell
npm.cmd test
```

## Deployment

See [deployment.md](./docs/deployment.md) for Docker Compose, persistent SQLite storage, Jenkins CI/CD, and AWS EC2 setup.

## Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| Student | `student@dmsimlabs.edu` | `student123` |
| Teacher | `teacher@dmsimlabs.edu` | `teacher123` |
| Admin | `admin@dmsimlabs.edu` | `admin123` |

## Main API endpoints

- `GET /health`
- `POST /api/auth/login`
- `POST /api/auth/register`
- `GET /api/auth/me`
- `GET /api/dashboard`
- `GET /api/wallet`
- `GET|POST|PATCH|DELETE /api/campaigns`
- `GET|POST|PATCH|DELETE /api/ads`
- `GET|POST|PATCH|DELETE /api/keywords`
- `GET|POST|PATCH|DELETE /api/audiences`
- `GET /api/learning`
- `GET /api/admin/overview`

Protected endpoints require:

```text
Authorization: Bearer <token>
```
.

