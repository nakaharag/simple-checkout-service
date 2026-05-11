# Simple Checkout Service - Design Spec

## Overview

A technical interview challenge MVP that exposes a single `POST /checkout` endpoint for calculating order totals with taxes and discounts. Includes a minimal React UI.

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Docker Compose Network                    │
├─────────────────┬─────────────────┬─────────────────────────┤
│   Frontend      │    Backend      │      PostgreSQL         │
│  (React/Vite)   │   (NestJS)      │                         │
│   Port 5173     │   Port 3000     │       Port 5432         │
└─────────────────┴─────────────────┴─────────────────────────┘
```

### Distributed Architecture

- **Stateless API**: No in-memory sessions or state
- **Shared persistence**: PostgreSQL as single source of truth
- **Horizontal scaling**: Multiple backend instances can run behind a load balancer

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, TypeScript, NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Frontend | React, Vite, TypeScript |
| Testing | Jest, Supertest |
| Infrastructure | Docker Compose |

## API Design

### POST /checkout

**Authentication**: Bearer token via `Authorization: Bearer <API_TOKEN>`

**Request**:
```json
{
  "items": [
    { "name": "Widget", "unit_price": 25.00, "quantity": 4 }
  ]
}
```

**Validation**:
- `items`: non-empty array (required)
- `item.name`: non-empty string (required)
- `item.unit_price`: positive number (required)
- `item.quantity`: positive integer (required)

**Response**:
```json
{
  "id": "uuid",
  "subtotal": 100.00,
  "taxes": 13.00,
  "discount": 0.00,
  "total": 113.00,
  "items": [
    { "name": "Widget", "unit_price": 25.00, "quantity": 4, "line_total": 100.00 }
  ],
  "created_at": "2026-05-11T10:00:00.000Z"
}
```

## Business Rules

| Rule | Formula |
|------|---------|
| Subtotal | `sum(unit_price * quantity)` for all items |
| Taxes | `subtotal * 0.13` (13%) |
| Discount | `subtotal * 0.10` if subtotal > 100, else 0 |
| Total | `subtotal + taxes - discount` |

## Money Handling

- Convert `unit_price` to cents internally for calculations
- Return values as decimal numbers rounded to 2 decimal places
- This avoids floating-point precision issues for MVP scope

## Data Model

```prisma
model Checkout {
  id        String         @id @default(uuid())
  subtotal  Decimal        @db.Decimal(10, 2)
  taxes     Decimal        @db.Decimal(10, 2)
  discount  Decimal        @db.Decimal(10, 2)
  total     Decimal        @db.Decimal(10, 2)
  createdAt DateTime       @default(now())
  items     CheckoutItem[]
}

model CheckoutItem {
  id         String   @id @default(uuid())
  checkoutId String
  name       String
  unitPrice  Decimal  @db.Decimal(10, 2)
  quantity   Int
  lineTotal  Decimal  @db.Decimal(10, 2)
  checkout   Checkout @relation(fields: [checkoutId], references: [id])
}
```

## Backend Layer Separation

```
CheckoutController (HTTP concerns)
        ↓
CheckoutService (orchestration)
        ↓
PricingCalculator (pure business logic)
        ↓
Prisma (persistence)
```

- **CheckoutController**: Handles HTTP request/response, applies auth guard
- **CheckoutService**: Validates input, calls calculator, persists to database
- **PricingCalculator**: Pure functions for subtotal, taxes, discount, total

## Authentication

- Simple Bearer token authentication
- Token read from `API_TOKEN` environment variable
- Guard returns 401 if token missing or invalid
- No user management, sessions, or JWT complexity

## Frontend

Single-page React app with:
- API token input field
- Editable item list (name, price, quantity)
- Add/remove item buttons
- Submit button with loading state
- Result card showing calculated totals
- Error message display

**Styling**: Clean, modern, minimal
- Centered card layout
- Light background
- Rounded inputs/buttons
- Single accent color

## Testing Strategy

### Unit Tests (PricingCalculator)
- Calculate subtotal correctly
- Calculate 13% taxes
- No discount when subtotal <= 100
- 10% discount when subtotal > 100
- Calculate total correctly

### E2E Tests (POST /checkout)
- Returns 401 without auth token
- Returns 401 with invalid token
- Returns 400 for invalid payload (empty items, missing fields)
- Returns 200 with correct calculations (no discount)
- Returns 200 with correct calculations (with discount)
- Persists checkout to database

## Project Structure

```
simple-checkout-service/
├── backend/
│   ├── src/
│   │   ├── checkout/
│   │   │   ├── checkout.controller.ts
│   │   │   ├── checkout.service.ts
│   │   │   ├── checkout.module.ts
│   │   │   ├── dto/
│   │   │   └── pricing-calculator.ts
│   │   ├── auth/
│   │   │   └── auth.guard.ts
│   │   ├── prisma/
│   │   │   └── prisma.service.ts
│   │   ├── app.module.ts
│   │   └── main.ts
│   ├── prisma/
│   │   └── schema.prisma
│   ├── test/
│   │   ├── checkout.e2e-spec.ts
│   │   └── pricing-calculator.spec.ts
│   ├── Dockerfile
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.tsx
│   │   ├── components/
│   │   └── main.tsx
│   ├── Dockerfile
│   └── package.json
├── docker-compose.yml
└── README.md
```

## Environment Variables

| Variable | Service | Description |
|----------|---------|-------------|
| DATABASE_URL | backend | PostgreSQL connection string |
| API_TOKEN | backend | Bearer token for authentication |
| VITE_API_BASE_URL | frontend | Backend API URL |

## Out of Scope

Explicitly excluded to keep MVP simple:
- User management / registration
- Shopping carts / sessions
- Inventory management
- Payment processing
- Product catalog
- Coupons / promo codes
- Admin dashboard
- JWT / OAuth authentication
