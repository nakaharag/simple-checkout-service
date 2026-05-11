# Simple Checkout Service

MVP that demonstrates a clean, stateless checkout API with PostgreSQL persistence, JWT authentication, and a minimal React UI.

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, TypeScript, NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Frontend | React, Vite, TypeScript |
| Testing | Jest, Supertest |
| Package Manager | pnpm |
| Infrastructure | Docker, Docker Compose |

## Architecture Decisions

### Layer Separation

```
CheckoutController (HTTP concerns)
        ↓
CheckoutService (orchestration)
        ↓
PricingCalculator (pure business logic)
        ↓
Prisma (persistence)
```

- **Controller**: Handles HTTP request/response, applies validation and auth guard
- **Service**: Orchestrates the flow - converts DTOs, calls calculator, persists results
- **PricingCalculator**: Pure functions with no dependencies - easy to test and reason about

### Money-Safe Calculations

- Unit prices are converted to cents internally to avoid floating-point errors
- All calculations happen in integer cents
- Results are converted back to dollars with 2 decimal place rounding
- This approach is sufficient for MVP while being trivial to upgrade to a proper money library

### Distributed Architecture

This service is designed to run in a distributed environment:

1. **Stateless API**: No in-memory sessions or state. Each request is self-contained.
2. **Shared PostgreSQL**: All instances read/write to the same database.
3. **No local caching**: Data consistency across instances is guaranteed.
4. **Horizontal scaling**: Deploy N backend instances behind a load balancer.

```
┌─────────────┐     ┌─────────────┐
│   Client    │     │   Client    │
└──────┬──────┘     └──────┬──────┘
       │                   │
       └─────────┬─────────┘
                 │
         ┌───────▼───────┐
         │ Load Balancer │
         └───────┬───────┘
                 │
       ┌─────────┼─────────┐
       │         │         │
┌──────▼──┐ ┌────▼────┐ ┌──▼──────┐
│Backend 1│ │Backend 2│ │Backend N│
└────┬────┘ └────┬────┘ └────┬────┘
     │           │           │
     └───────────┼───────────┘
                 │
         ┌───────▼───────┐
         │  PostgreSQL   │
         └───────────────┘
```

## Authentication

JWT-based authentication with a token endpoint.

**Flow:**
1. Exchange your API key for a JWT via `POST /auth/token`
2. Use the JWT in the `Authorization` header for protected endpoints

**Why this approach?**
- Stateless authentication (supports distributed deployment)
- Token expiration (1 hour by default)
- Easy to extend with claims/scopes
- No session storage required

**Step 1: Get JWT Token**
```bash
curl -X POST http://localhost:3000/auth/token \
  -H "Content-Type: application/json" \
  -d '{"api_key": "my-secret-token-123"}'
```

Response:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600
}
```

**Step 2: Use JWT for requests**
```
Authorization: Bearer <access_token>
```

## Persistence

Every successful checkout is persisted to PostgreSQL with:
- Unique UUID
- Calculated totals (subtotal, taxes, discount, total)
- All items with line totals
- Timestamp

This enables:
- Audit trail of all transactions
- Historical analysis
- Data recovery
- Debugging

## API Examples

> **Postman Collection:** Import `docs/Simple Checkout.postman_collection.json` for ready-to-use requests.

### List past checkouts

```bash
curl -X GET "http://localhost:3000/checkout?limit=10" \
  -H "Authorization: Bearer $TOKEN"
```

Response:
```json
[
  {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "subtotal": 100.00,
    "taxes": 13.00,
    "discount": 0.00,
    "total": 113.00,
    "items": [...],
    "created_at": "2026-05-11T10:30:00.000Z"
  }
]
```

### Successful checkout (no discount)

```bash
# First, get a JWT token
TOKEN=$(curl -s -X POST http://localhost:3000/auth/token \
  -H "Content-Type: application/json" \
  -d '{"api_key": "my-secret-token-123"}' | jq -r '.access_token')

# Then, make the checkout request
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "items": [
      {"name": "Widget", "unit_price": 25.00, "quantity": 4}
    ]
  }'
```

Response:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "subtotal": 100.00,
  "taxes": 13.00,
  "discount": 0.00,
  "total": 113.00,
  "items": [
    {
      "name": "Widget",
      "unit_price": 25.00,
      "quantity": 4,
      "line_total": 100.00
    }
  ],
  "created_at": "2026-05-11T10:30:00.000Z"
}
```

### Successful checkout (with discount)

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "items": [
      {"name": "Premium Widget", "unit_price": 50.50, "quantity": 4}
    ]
  }'
```

Response:
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440001",
  "subtotal": 202.00,
  "taxes": 26.26,
  "discount": 20.20,
  "total": 208.06,
  "items": [
    {
      "name": "Premium Widget",
      "unit_price": 50.50,
      "quantity": 4,
      "line_total": 202.00
    }
  ],
  "created_at": "2026-05-11T10:31:00.000Z"
}
```

### Invalid API key

```bash
curl -X POST http://localhost:3000/auth/token \
  -H "Content-Type: application/json" \
  -d '{"api_key": "wrong-key"}'
```

Response (401):
```json
{
  "statusCode": 401,
  "message": "Invalid API key"
}
```

### Invalid or expired JWT

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer invalid-or-expired-token" \
  -d '{"items": [{"name": "Test", "unit_price": 10, "quantity": 1}]}'
```

Response (401):
```json
{
  "statusCode": 401,
  "message": "Invalid or expired token"
}
```

### Invalid payload

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{"items": []}'
```

Response (400):
```json
{
  "statusCode": 400,
  "message": ["items must contain at least 1 elements"]
}
```

## Local Setup

### Prerequisites

- Docker and Docker Compose
- Node.js 20+ (for running tests locally)
- pnpm (`npm install -g pnpm` or `corepack enable`)

### Start all services

```bash
docker compose up --build
```

This starts:
- PostgreSQL on port 5432
- Backend on port 3000
- Frontend on port 8080

### Access the UI

Open http://localhost:8080 in your browser.

1. Enter API key: `my-secret-token-123`
2. Click "Login" to authenticate
3. Add items and calculate checkout

### Stop services

```bash
docker compose down
```

To also remove the database volume:
```bash
docker compose down -v
```

## Running Tests

### Unit tests

```bash
cd backend
pnpm install
pnpm test
```

### E2E tests

E2E tests require PostgreSQL. Start it first:

```bash
docker compose up postgres -d
```

Create a `.env` file in the backend directory:
```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/checkout?schema=public"
API_TOKEN="test-token-123"
JWT_SECRET="test-jwt-secret"
```

Run migrations and tests:
```bash
cd backend
pnpm prisma migrate deploy
pnpm test:e2e
```

## Future Improvements

### Authentication
- OAuth 2.0 integration
- API key rotation
- Refresh tokens

### Idempotency
- Add `Idempotency-Key` header support
- Prevent duplicate charges on network retries

### Configurability
- Tax rates per region
- Tiered discount rules
- Configurable thresholds

### Observability
- Structured logging (Winston/Pino)
- Metrics endpoint (Prometheus)
- Distributed tracing (OpenTelemetry)
- Health check endpoint

### CI/CD
- GitHub Actions workflow
- Automated testing on PR
- Container image publishing
- Kubernetes deployment manifests

### Money Handling
- Use decimal.js or dinero.js for precise calculations
- Or adopt cents-only model throughout the stack
- Support multiple currencies

---