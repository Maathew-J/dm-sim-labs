# API quick reference

## Login

```http
POST /api/auth/login
Content-Type: application/json

{"email":"student@dmsimlabs.edu","password":"student123"}
```

The response contains `user` and a JWT `token`.

## Dashboard

```http
GET /api/dashboard
Authorization: Bearer <token>
```

Returns campaigns, campaign totals, wallet summary, and notifications for the authenticated user.

## Analytics sample data

```http
GET /api/analytics
Authorization: Bearer <token>
```

Returns the signed-in user's seeded performance time series, demographics, locations, and device metrics, plus the shared keyword planner ideas catalog.

## Campaigns

```http
GET /api/campaigns
POST /api/campaigns
PATCH /api/campaigns/:id
DELETE /api/campaigns/:id
Authorization: Bearer <token>
```

Example create body:

```json
{
  "name": "Search Campaign",
  "objective": "Conversions",
  "type": "Search",
  "dailyBudget": 100,
  "totalBudget": 3000,
  "biddingStrategy": "Maximize Conversions",
  "status": "Draft"
}
```

All resource queries are scoped to the authenticated user's `userId` and use parameterized SQLite statements.

