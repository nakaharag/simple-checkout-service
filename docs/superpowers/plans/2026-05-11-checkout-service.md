# Simple Checkout Service Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a stateless checkout API with PostgreSQL persistence, Bearer token auth, and a minimal React UI.

**Architecture:** NestJS backend with layered separation (Controller → Service → PricingCalculator → Prisma). React/Vite frontend calls the API. All services orchestrated via Docker Compose.

**Tech Stack:** Node.js, TypeScript, NestJS, Prisma, PostgreSQL, React, Vite, Jest, Supertest, Docker

---

## File Structure

```
simple-checkout-service/
├── backend/
│   ├── src/
│   │   ├── main.ts                           # App bootstrap
│   │   ├── app.module.ts                     # Root module
│   │   ├── auth/
│   │   │   └── auth.guard.ts                 # Bearer token guard
│   │   ├── checkout/
│   │   │   ├── checkout.module.ts            # Checkout feature module
│   │   │   ├── checkout.controller.ts        # HTTP layer
│   │   │   ├── checkout.service.ts           # Orchestration layer
│   │   │   ├── pricing-calculator.ts         # Pure business logic
│   │   │   └── dto/
│   │   │       ├── checkout-request.dto.ts   # Input validation
│   │   │       └── checkout-response.dto.ts  # Response shape
│   │   └── prisma/
│   │       └── prisma.service.ts             # Prisma client wrapper
│   ├── prisma/
│   │   └── schema.prisma                     # Database schema
│   ├── test/
│   │   ├── pricing-calculator.spec.ts        # Unit tests
│   │   └── checkout.e2e-spec.ts              # E2E tests
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.build.json
│   ├── nest-cli.json
│   └── jest.config.js
├── frontend/
│   ├── src/
│   │   ├── main.tsx                          # React entry
│   │   ├── App.tsx                           # Main component
│   │   ├── App.css                           # Styles
│   │   └── vite-env.d.ts                     # Vite types
│   ├── index.html
│   ├── Dockerfile
│   ├── package.json
│   ├── tsconfig.json
│   ├── tsconfig.node.json
│   └── vite.config.ts
├── docker-compose.yml
└── README.md
```

---

## Task 1: Initialize Backend Project

**Files:**
- Create: `backend/package.json`
- Create: `backend/tsconfig.json`
- Create: `backend/tsconfig.build.json`
- Create: `backend/nest-cli.json`
- Create: `backend/.env.example`

- [ ] **Step 1: Create backend directory and initialize package.json**

```bash
cd /Users/nakahara/Documents/simple-checkout-service
mkdir -p backend
cd backend
```

Create `backend/package.json`:

```json
{
  "name": "simple-checkout-backend",
  "version": "1.0.0",
  "description": "Simple checkout service backend",
  "main": "dist/main.js",
  "scripts": {
    "build": "nest build",
    "start": "nest start",
    "start:dev": "nest start --watch",
    "start:prod": "node dist/main",
    "test": "jest",
    "test:e2e": "jest --config ./test/jest-e2e.config.js",
    "prisma:generate": "prisma generate",
    "prisma:migrate": "prisma migrate deploy",
    "prisma:migrate:dev": "prisma migrate dev"
  },
  "dependencies": {
    "@nestjs/common": "^10.3.0",
    "@nestjs/core": "^10.3.0",
    "@nestjs/platform-express": "^10.3.0",
    "@prisma/client": "^5.9.0",
    "class-transformer": "^0.5.1",
    "class-validator": "^0.14.1",
    "reflect-metadata": "^0.2.1",
    "rxjs": "^7.8.1"
  },
  "devDependencies": {
    "@nestjs/cli": "^10.3.0",
    "@nestjs/schematics": "^10.1.0",
    "@nestjs/testing": "^10.3.0",
    "@types/express": "^4.17.21",
    "@types/jest": "^29.5.11",
    "@types/node": "^20.11.0",
    "@types/supertest": "^6.0.2",
    "jest": "^29.7.0",
    "prisma": "^5.9.0",
    "supertest": "^6.3.4",
    "ts-jest": "^29.1.1",
    "ts-node": "^10.9.2",
    "typescript": "^5.3.3"
  }
}
```

- [ ] **Step 2: Create TypeScript configuration**

Create `backend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "module": "commonjs",
    "declaration": true,
    "removeComments": true,
    "emitDecoratorMetadata": true,
    "experimentalDecorators": true,
    "allowSyntheticDefaultImports": true,
    "target": "ES2021",
    "sourceMap": true,
    "outDir": "./dist",
    "baseUrl": "./",
    "incremental": true,
    "skipLibCheck": true,
    "strict": true,
    "strictNullChecks": true,
    "noImplicitAny": true,
    "strictBindCallApply": true,
    "forceConsistentCasingInFileNames": true,
    "noFallthroughCasesInSwitch": true,
    "esModuleInterop": true
  }
}
```

Create `backend/tsconfig.build.json`:

```json
{
  "extends": "./tsconfig.json",
  "exclude": ["node_modules", "test", "dist", "**/*spec.ts"]
}
```

- [ ] **Step 3: Create NestJS CLI configuration**

Create `backend/nest-cli.json`:

```json
{
  "$schema": "https://json.schemastore.org/nest-cli",
  "collection": "@nestjs/schematics",
  "sourceRoot": "src",
  "compilerOptions": {
    "deleteOutDir": true
  }
}
```

- [ ] **Step 4: Create environment example file**

Create `backend/.env.example`:

```env
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/checkout?schema=public"
API_TOKEN="your-secret-token-here"
```

- [ ] **Step 5: Install dependencies**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service/backend && npm install
```

Expected: Dependencies installed successfully.

---

## Task 2: Set Up Prisma Schema

**Files:**
- Create: `backend/prisma/schema.prisma`

- [ ] **Step 1: Create Prisma schema**

Create `backend/prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

model Checkout {
  id        String         @id @default(uuid())
  subtotal  Decimal        @db.Decimal(10, 2)
  taxes     Decimal        @db.Decimal(10, 2)
  discount  Decimal        @db.Decimal(10, 2)
  total     Decimal        @db.Decimal(10, 2)
  createdAt DateTime       @default(now()) @map("created_at")
  items     CheckoutItem[]

  @@map("checkouts")
}

model CheckoutItem {
  id         String   @id @default(uuid())
  checkoutId String   @map("checkout_id")
  name       String
  unitPrice  Decimal  @map("unit_price") @db.Decimal(10, 2)
  quantity   Int
  lineTotal  Decimal  @map("line_total") @db.Decimal(10, 2)
  checkout   Checkout @relation(fields: [checkoutId], references: [id], onDelete: Cascade)

  @@map("checkout_items")
}
```

- [ ] **Step 2: Generate Prisma client**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service/backend && npx prisma generate
```

Expected: Prisma Client generated successfully.

---

## Task 3: Create Prisma Service

**Files:**
- Create: `backend/src/prisma/prisma.service.ts`

- [ ] **Step 1: Create prisma directory**

```bash
mkdir -p /Users/nakahara/Documents/simple-checkout-service/backend/src/prisma
```

- [ ] **Step 2: Create PrismaService**

Create `backend/src/prisma/prisma.service.ts`:

```typescript
import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
```

---

## Task 4: Create PricingCalculator with TDD

**Files:**
- Create: `backend/src/checkout/pricing-calculator.ts`
- Create: `backend/test/pricing-calculator.spec.ts`
- Create: `backend/jest.config.js`

- [ ] **Step 1: Create Jest configuration**

Create `backend/jest.config.js`:

```javascript
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testRegex: '.*\\.spec\\.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  collectCoverageFrom: ['src/**/*.(t|j)s'],
  coverageDirectory: './coverage',
  testEnvironment: 'node',
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1',
  },
};
```

- [ ] **Step 2: Create checkout directory**

```bash
mkdir -p /Users/nakahara/Documents/simple-checkout-service/backend/src/checkout
mkdir -p /Users/nakahara/Documents/simple-checkout-service/backend/test
```

- [ ] **Step 3: Write failing tests for PricingCalculator**

Create `backend/test/pricing-calculator.spec.ts`:

```typescript
import { PricingCalculator, CheckoutCalculation, LineItem } from '../src/checkout/pricing-calculator';

describe('PricingCalculator', () => {
  let calculator: PricingCalculator;

  beforeEach(() => {
    calculator = new PricingCalculator();
  });

  describe('calculate', () => {
    it('should calculate subtotal as sum of line totals', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 1000, quantity: 2 }, // $10 * 2 = $20
        { name: 'Item B', unitPriceCents: 500, quantity: 3 },  // $5 * 3 = $15
      ];

      const result = calculator.calculate(items);

      expect(result.subtotal).toBe(35.0);
    });

    it('should calculate taxes as 13% of subtotal', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 10000, quantity: 1 }, // $100
      ];

      const result = calculator.calculate(items);

      expect(result.taxes).toBe(13.0);
    });

    it('should apply no discount when subtotal is exactly 100', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 10000, quantity: 1 }, // $100
      ];

      const result = calculator.calculate(items);

      expect(result.discount).toBe(0);
    });

    it('should apply no discount when subtotal is less than 100', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 5000, quantity: 1 }, // $50
      ];

      const result = calculator.calculate(items);

      expect(result.discount).toBe(0);
    });

    it('should apply 10% discount when subtotal is greater than 100', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 10100, quantity: 1 }, // $101
      ];

      const result = calculator.calculate(items);

      expect(result.discount).toBe(10.1);
    });

    it('should calculate total as subtotal + taxes - discount', () => {
      const items: LineItem[] = [
        { name: 'Item A', unitPriceCents: 20000, quantity: 1 }, // $200
      ];

      const result = calculator.calculate(items);

      // subtotal = 200, taxes = 26, discount = 20, total = 206
      expect(result.subtotal).toBe(200.0);
      expect(result.taxes).toBe(26.0);
      expect(result.discount).toBe(20.0);
      expect(result.total).toBe(206.0);
    });

    it('should return line totals for each item', () => {
      const items: LineItem[] = [
        { name: 'Widget', unitPriceCents: 2500, quantity: 4 }, // $25 * 4 = $100
      ];

      const result = calculator.calculate(items);

      expect(result.lineItems).toHaveLength(1);
      expect(result.lineItems[0]).toEqual({
        name: 'Widget',
        unitPrice: 25.0,
        quantity: 4,
        lineTotal: 100.0,
      });
    });

    it('should handle multiple items correctly', () => {
      const items: LineItem[] = [
        { name: 'A', unitPriceCents: 5000, quantity: 2 },  // $100
        { name: 'B', unitPriceCents: 1500, quantity: 1 },  // $15
      ];

      const result = calculator.calculate(items);

      // subtotal = 115, taxes = 14.95, discount = 11.5, total = 118.45
      expect(result.subtotal).toBe(115.0);
      expect(result.taxes).toBe(14.95);
      expect(result.discount).toBe(11.5);
      expect(result.total).toBe(118.45);
    });

    it('should round to 2 decimal places', () => {
      const items: LineItem[] = [
        { name: 'Item', unitPriceCents: 3333, quantity: 1 }, // $33.33
      ];

      const result = calculator.calculate(items);

      expect(result.subtotal).toBe(33.33);
      expect(result.taxes).toBe(4.33); // 33.33 * 0.13 = 4.3329 → 4.33
    });
  });
});
```

- [ ] **Step 4: Run tests to verify they fail**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service/backend && npm test -- test/pricing-calculator.spec.ts
```

Expected: FAIL - Cannot find module '../src/checkout/pricing-calculator'

- [ ] **Step 5: Implement PricingCalculator**

Create `backend/src/checkout/pricing-calculator.ts`:

```typescript
export interface LineItem {
  name: string;
  unitPriceCents: number;
  quantity: number;
}

export interface CalculatedLineItem {
  name: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
}

export interface CheckoutCalculation {
  subtotal: number;
  taxes: number;
  discount: number;
  total: number;
  lineItems: CalculatedLineItem[];
}

const TAX_RATE = 0.13;
const DISCOUNT_RATE = 0.10;
const DISCOUNT_THRESHOLD_CENTS = 10000; // $100

export class PricingCalculator {
  calculate(items: LineItem[]): CheckoutCalculation {
    const lineItems = items.map((item) => this.calculateLineItem(item));
    const subtotalCents = lineItems.reduce((sum, item) => sum + item.lineTotalCents, 0);

    const taxesCents = Math.round(subtotalCents * TAX_RATE);
    const discountCents = subtotalCents > DISCOUNT_THRESHOLD_CENTS
      ? Math.round(subtotalCents * DISCOUNT_RATE)
      : 0;
    const totalCents = subtotalCents + taxesCents - discountCents;

    return {
      subtotal: this.centsToDollars(subtotalCents),
      taxes: this.centsToDollars(taxesCents),
      discount: this.centsToDollars(discountCents),
      total: this.centsToDollars(totalCents),
      lineItems: lineItems.map(({ name, unitPrice, quantity, lineTotalCents }) => ({
        name,
        unitPrice,
        quantity,
        lineTotal: this.centsToDollars(lineTotalCents),
      })),
    };
  }

  private calculateLineItem(item: LineItem): {
    name: string;
    unitPrice: number;
    quantity: number;
    lineTotalCents: number;
  } {
    const lineTotalCents = item.unitPriceCents * item.quantity;
    return {
      name: item.name,
      unitPrice: this.centsToDollars(item.unitPriceCents),
      quantity: item.quantity,
      lineTotalCents,
    };
  }

  private centsToDollars(cents: number): number {
    return Math.round(cents) / 100;
  }
}
```

- [ ] **Step 6: Run tests to verify they pass**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service/backend && npm test -- test/pricing-calculator.spec.ts
```

Expected: All tests PASS.

---

## Task 5: Create DTOs

**Files:**
- Create: `backend/src/checkout/dto/checkout-request.dto.ts`
- Create: `backend/src/checkout/dto/checkout-response.dto.ts`

- [ ] **Step 1: Create dto directory**

```bash
mkdir -p /Users/nakahara/Documents/simple-checkout-service/backend/src/checkout/dto
```

- [ ] **Step 2: Create request DTO with validation**

Create `backend/src/checkout/dto/checkout-request.dto.ts`:

```typescript
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsInt,
  IsString,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CheckoutItemDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsNumber()
  @IsPositive()
  unit_price!: number;

  @IsInt()
  @IsPositive()
  quantity!: number;
}

export class CheckoutRequestDto {
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CheckoutItemDto)
  items!: CheckoutItemDto[];
}
```

- [ ] **Step 3: Create response DTO**

Create `backend/src/checkout/dto/checkout-response.dto.ts`:

```typescript
export interface CheckoutItemResponse {
  name: string;
  unit_price: number;
  quantity: number;
  line_total: number;
}

export interface CheckoutResponse {
  id: string;
  subtotal: number;
  taxes: number;
  discount: number;
  total: number;
  items: CheckoutItemResponse[];
  created_at: string;
}
```

---

## Task 6: Create Auth Guard

**Files:**
- Create: `backend/src/auth/auth.guard.ts`

- [ ] **Step 1: Create auth directory**

```bash
mkdir -p /Users/nakahara/Documents/simple-checkout-service/backend/src/auth
```

- [ ] **Step 2: Create Bearer token auth guard**

Create `backend/src/auth/auth.guard.ts`:

```typescript
import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const authHeader = request.headers.authorization;

    if (!authHeader) {
      throw new UnauthorizedException('Missing authorization header');
    }

    const [type, token] = authHeader.split(' ');

    if (type !== 'Bearer' || !token) {
      throw new UnauthorizedException('Invalid authorization format');
    }

    const expectedToken = process.env.API_TOKEN;

    if (!expectedToken) {
      throw new UnauthorizedException('API_TOKEN not configured');
    }

    if (token !== expectedToken) {
      throw new UnauthorizedException('Invalid token');
    }

    return true;
  }
}
```

---

## Task 7: Create Checkout Service

**Files:**
- Create: `backend/src/checkout/checkout.service.ts`

- [ ] **Step 1: Create CheckoutService**

Create `backend/src/checkout/checkout.service.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { PricingCalculator, LineItem } from './pricing-calculator';
import { CheckoutRequestDto } from './dto/checkout-request.dto';
import { CheckoutResponse } from './dto/checkout-response.dto';
import { Decimal } from '@prisma/client/runtime/library';

@Injectable()
export class CheckoutService {
  private readonly pricingCalculator = new PricingCalculator();

  constructor(private readonly prisma: PrismaService) {}

  async processCheckout(dto: CheckoutRequestDto): Promise<CheckoutResponse> {
    const lineItems: LineItem[] = dto.items.map((item) => ({
      name: item.name,
      unitPriceCents: Math.round(item.unit_price * 100),
      quantity: item.quantity,
    }));

    const calculation = this.pricingCalculator.calculate(lineItems);

    const checkout = await this.prisma.checkout.create({
      data: {
        subtotal: new Decimal(calculation.subtotal),
        taxes: new Decimal(calculation.taxes),
        discount: new Decimal(calculation.discount),
        total: new Decimal(calculation.total),
        items: {
          create: calculation.lineItems.map((item) => ({
            name: item.name,
            unitPrice: new Decimal(item.unitPrice),
            quantity: item.quantity,
            lineTotal: new Decimal(item.lineTotal),
          })),
        },
      },
      include: {
        items: true,
      },
    });

    return {
      id: checkout.id,
      subtotal: checkout.subtotal.toNumber(),
      taxes: checkout.taxes.toNumber(),
      discount: checkout.discount.toNumber(),
      total: checkout.total.toNumber(),
      items: checkout.items.map((item) => ({
        name: item.name,
        unit_price: item.unitPrice.toNumber(),
        quantity: item.quantity,
        line_total: item.lineTotal.toNumber(),
      })),
      created_at: checkout.createdAt.toISOString(),
    };
  }
}
```

---

## Task 8: Create Checkout Controller

**Files:**
- Create: `backend/src/checkout/checkout.controller.ts`

- [ ] **Step 1: Create CheckoutController**

Create `backend/src/checkout/checkout.controller.ts`:

```typescript
import {
  Controller,
  Post,
  Body,
  UseGuards,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { CheckoutRequestDto } from './dto/checkout-request.dto';
import { CheckoutResponse } from './dto/checkout-response.dto';
import { AuthGuard } from '../auth/auth.guard';

@Controller()
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post('checkout')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  async checkout(@Body() dto: CheckoutRequestDto): Promise<CheckoutResponse> {
    return this.checkoutService.processCheckout(dto);
  }
}
```

---

## Task 9: Create Checkout Module

**Files:**
- Create: `backend/src/checkout/checkout.module.ts`

- [ ] **Step 1: Create CheckoutModule**

Create `backend/src/checkout/checkout.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { CheckoutController } from './checkout.controller';
import { CheckoutService } from './checkout.service';
import { PrismaService } from '../prisma/prisma.service';

@Module({
  controllers: [CheckoutController],
  providers: [CheckoutService, PrismaService],
})
export class CheckoutModule {}
```

---

## Task 10: Create App Module and Main Entry

**Files:**
- Create: `backend/src/app.module.ts`
- Create: `backend/src/main.ts`

- [ ] **Step 1: Create AppModule**

Create `backend/src/app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { CheckoutModule } from './checkout/checkout.module';

@Module({
  imports: [CheckoutModule],
})
export class AppModule {}
```

- [ ] **Step 2: Create main.ts**

Create `backend/src/main.ts`:

```typescript
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  app.enableCors({
    origin: process.env.CORS_ORIGIN || '*',
    methods: ['GET', 'POST'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`Backend running on port ${port}`);
}

bootstrap();
```

---

## Task 11: Create E2E Tests

**Files:**
- Create: `backend/test/jest-e2e.config.js`
- Create: `backend/test/checkout.e2e-spec.ts`

- [ ] **Step 1: Create E2E Jest configuration**

Create `backend/test/jest-e2e.config.js`:

```javascript
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '..',
  testEnvironment: 'node',
  testRegex: '.e2e-spec.ts$',
  transform: {
    '^.+\\.(t|j)s$': 'ts-jest',
  },
  moduleNameMapper: {
    '^src/(.*)$': '<rootDir>/src/$1',
  },
};
```

- [ ] **Step 2: Create E2E tests**

Create `backend/test/checkout.e2e-spec.ts`:

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('POST /checkout (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const API_TOKEN = 'test-token-123';

  beforeAll(async () => {
    process.env.API_TOKEN = API_TOKEN;

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );

    prisma = app.get(PrismaService);
    await app.init();
  });

  afterAll(async () => {
    await prisma.$disconnect();
    await app.close();
  });

  beforeEach(async () => {
    await prisma.checkoutItem.deleteMany();
    await prisma.checkout.deleteMany();
  });

  describe('Authentication', () => {
    it('should return 401 without authorization header', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .send({ items: [{ name: 'Test', unit_price: 10, quantity: 1 }] });

      expect(response.status).toBe(401);
    });

    it('should return 401 with invalid token', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', 'Bearer wrong-token')
        .send({ items: [{ name: 'Test', unit_price: 10, quantity: 1 }] });

      expect(response.status).toBe(401);
    });

    it('should return 401 with malformed authorization header', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', 'InvalidFormat')
        .send({ items: [{ name: 'Test', unit_price: 10, quantity: 1 }] });

      expect(response.status).toBe(401);
    });
  });

  describe('Validation', () => {
    it('should return 400 for empty items array', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({ items: [] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing items', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({});

      expect(response.status).toBe(400);
    });

    it('should return 400 for empty item name', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({ items: [{ name: '', unit_price: 10, quantity: 1 }] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for negative unit_price', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({ items: [{ name: 'Test', unit_price: -10, quantity: 1 }] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for zero quantity', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({ items: [{ name: 'Test', unit_price: 10, quantity: 0 }] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for non-integer quantity', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({ items: [{ name: 'Test', unit_price: 10, quantity: 1.5 }] });

      expect(response.status).toBe(400);
    });
  });

  describe('Checkout calculation', () => {
    it('should calculate checkout without discount (subtotal <= 100)', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({
          items: [{ name: 'Widget', unit_price: 25, quantity: 4 }], // $100
        });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        subtotal: 100,
        taxes: 13,
        discount: 0,
        total: 113,
      });
      expect(response.body.id).toBeDefined();
      expect(response.body.created_at).toBeDefined();
      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0]).toMatchObject({
        name: 'Widget',
        unit_price: 25,
        quantity: 4,
        line_total: 100,
      });
    });

    it('should calculate checkout with discount (subtotal > 100)', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({
          items: [{ name: 'Premium Widget', unit_price: 50.5, quantity: 4 }], // $202
        });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        subtotal: 202,
        taxes: 26.26,
        discount: 20.2,
        total: 208.06,
      });
    });

    it('should handle multiple items correctly', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({
          items: [
            { name: 'Item A', unit_price: 50, quantity: 2 }, // $100
            { name: 'Item B', unit_price: 15, quantity: 1 }, // $15
          ],
        });

      // subtotal = 115, taxes = 14.95, discount = 11.5, total = 118.45
      expect(response.status).toBe(200);
      expect(response.body.subtotal).toBe(115);
      expect(response.body.taxes).toBe(14.95);
      expect(response.body.discount).toBe(11.5);
      expect(response.body.total).toBe(118.45);
      expect(response.body.items).toHaveLength(2);
    });

    it('should persist checkout to database', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${API_TOKEN}`)
        .send({
          items: [{ name: 'Persisted Item', unit_price: 30, quantity: 2 }],
        });

      expect(response.status).toBe(200);

      const checkout = await prisma.checkout.findUnique({
        where: { id: response.body.id },
        include: { items: true },
      });

      expect(checkout).not.toBeNull();
      expect(checkout?.subtotal.toNumber()).toBe(60);
      expect(checkout?.items).toHaveLength(1);
      expect(checkout?.items[0].name).toBe('Persisted Item');
    });
  });
});
```

- [ ] **Step 3: Run E2E tests**

Note: E2E tests require a running PostgreSQL database. They will be run after Docker setup.

---

## Task 12: Create Backend Dockerfile

**Files:**
- Create: `backend/Dockerfile`
- Create: `backend/.dockerignore`

- [ ] **Step 1: Create Dockerfile**

Create `backend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
COPY prisma ./prisma/

RUN npm ci

COPY . .

RUN npx prisma generate
RUN npm run build

FROM node:20-alpine AS runner

WORKDIR /app

COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package*.json ./

EXPOSE 3000

CMD ["sh", "-c", "npx prisma migrate deploy && npm run start:prod"]
```

- [ ] **Step 2: Create .dockerignore**

Create `backend/.dockerignore`:

```
node_modules
dist
.env
*.log
coverage
.git
```

---

## Task 13: Initialize Frontend Project

**Files:**
- Create: `frontend/package.json`
- Create: `frontend/tsconfig.json`
- Create: `frontend/tsconfig.node.json`
- Create: `frontend/vite.config.ts`
- Create: `frontend/index.html`

- [ ] **Step 1: Create frontend directory**

```bash
mkdir -p /Users/nakahara/Documents/simple-checkout-service/frontend/src
```

- [ ] **Step 2: Create package.json**

Create `frontend/package.json`:

```json
{
  "name": "simple-checkout-frontend",
  "private": true,
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc && vite build",
    "preview": "vite preview"
  },
  "dependencies": {
    "react": "^18.2.0",
    "react-dom": "^18.2.0"
  },
  "devDependencies": {
    "@types/react": "^18.2.48",
    "@types/react-dom": "^18.2.18",
    "@vitejs/plugin-react": "^4.2.1",
    "typescript": "^5.3.3",
    "vite": "^5.0.12"
  }
}
```

- [ ] **Step 3: Create TypeScript configs**

Create `frontend/tsconfig.json`:

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "useDefineForClassFields": true,
    "lib": ["ES2020", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "skipLibCheck": true,
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "resolveJsonModule": true,
    "isolatedModules": true,
    "noEmit": true,
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"],
  "references": [{ "path": "./tsconfig.node.json" }]
}
```

Create `frontend/tsconfig.node.json`:

```json
{
  "compilerOptions": {
    "composite": true,
    "skipLibCheck": true,
    "module": "ESNext",
    "moduleResolution": "bundler",
    "allowSyntheticDefaultImports": true,
    "strict": true
  },
  "include": ["vite.config.ts"]
}
```

- [ ] **Step 4: Create Vite config**

Create `frontend/vite.config.ts`:

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
  },
});
```

- [ ] **Step 5: Create index.html**

Create `frontend/index.html`:

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>Simple Checkout</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Install dependencies**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service/frontend && npm install
```

---

## Task 14: Create Frontend Components

**Files:**
- Create: `frontend/src/main.tsx`
- Create: `frontend/src/App.tsx`
- Create: `frontend/src/App.css`
- Create: `frontend/src/vite-env.d.ts`

- [ ] **Step 1: Create vite-env.d.ts**

Create `frontend/src/vite-env.d.ts`:

```typescript
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

- [ ] **Step 2: Create main.tsx**

Create `frontend/src/main.tsx`:

```typescript
import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './App.css';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
```

- [ ] **Step 3: Create App.tsx**

Create `frontend/src/App.tsx`:

```typescript
import { useState } from 'react';

interface CheckoutItem {
  name: string;
  unit_price: string;
  quantity: string;
}

interface CheckoutResult {
  id: string;
  subtotal: number;
  taxes: number;
  discount: number;
  total: number;
  items: Array<{
    name: string;
    unit_price: number;
    quantity: number;
    line_total: number;
  }>;
  created_at: string;
}

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3000';

function App() {
  const [apiToken, setApiToken] = useState('');
  const [items, setItems] = useState<CheckoutItem[]>([
    { name: '', unit_price: '', quantity: '' },
  ]);
  const [result, setResult] = useState<CheckoutResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const addItem = () => {
    setItems([...items, { name: '', unit_price: '', quantity: '' }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const updateItem = (index: number, field: keyof CheckoutItem, value: string) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    setItems(newItems);
  };

  const handleSubmit = async () => {
    setError(null);
    setResult(null);
    setLoading(true);

    try {
      const payload = {
        items: items.map((item) => ({
          name: item.name,
          unit_price: parseFloat(item.unit_price),
          quantity: parseInt(item.quantity, 10),
        })),
      };

      const response = await fetch(`${API_BASE_URL}/checkout`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiToken}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `Error: ${response.status}`);
      }

      const data: CheckoutResult = await response.json();
      setResult(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (value: number) => {
    return `$${value.toFixed(2)}`;
  };

  return (
    <div className="container">
      <div className="card">
        <h1>Simple Checkout</h1>

        <div className="form-group">
          <label htmlFor="apiToken">API Token</label>
          <input
            id="apiToken"
            type="password"
            value={apiToken}
            onChange={(e) => setApiToken(e.target.value)}
            placeholder="Enter your API token"
          />
        </div>

        <div className="items-section">
          <h2>Items</h2>
          {items.map((item, index) => (
            <div key={index} className="item-row">
              <input
                type="text"
                value={item.name}
                onChange={(e) => updateItem(index, 'name', e.target.value)}
                placeholder="Item name"
                className="item-name"
              />
              <input
                type="number"
                value={item.unit_price}
                onChange={(e) => updateItem(index, 'unit_price', e.target.value)}
                placeholder="Price"
                step="0.01"
                min="0"
                className="item-price"
              />
              <input
                type="number"
                value={item.quantity}
                onChange={(e) => updateItem(index, 'quantity', e.target.value)}
                placeholder="Qty"
                min="1"
                className="item-quantity"
              />
              <button
                type="button"
                onClick={() => removeItem(index)}
                className="btn-remove"
                disabled={items.length === 1}
              >
                Remove
              </button>
            </div>
          ))}
          <button type="button" onClick={addItem} className="btn-add">
            + Add Item
          </button>
        </div>

        <button
          type="button"
          onClick={handleSubmit}
          className="btn-submit"
          disabled={loading || !apiToken}
        >
          {loading ? 'Processing...' : 'Calculate Checkout'}
        </button>

        {error && <div className="error">{error}</div>}

        {result && (
          <div className="result">
            <h2>Checkout Result</h2>
            <div className="result-id">ID: {result.id}</div>
            <div className="result-items">
              {result.items.map((item, index) => (
                <div key={index} className="result-item">
                  <span>{item.name}</span>
                  <span>
                    {item.quantity} x {formatCurrency(item.unit_price)} ={' '}
                    {formatCurrency(item.line_total)}
                  </span>
                </div>
              ))}
            </div>
            <div className="result-totals">
              <div className="result-row">
                <span>Subtotal</span>
                <span>{formatCurrency(result.subtotal)}</span>
              </div>
              <div className="result-row">
                <span>Taxes (13%)</span>
                <span>{formatCurrency(result.taxes)}</span>
              </div>
              <div className="result-row">
                <span>Discount {result.discount > 0 ? '(10%)' : ''}</span>
                <span>-{formatCurrency(result.discount)}</span>
              </div>
              <div className="result-row total">
                <span>Total</span>
                <span>{formatCurrency(result.total)}</span>
              </div>
            </div>
            <div className="result-date">
              Created: {new Date(result.created_at).toLocaleString()}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default App;
```

- [ ] **Step 4: Create App.css**

Create `frontend/src/App.css`:

```css
* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

body {
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen,
    Ubuntu, Cantarell, sans-serif;
  background-color: #f5f5f5;
  color: #333;
  line-height: 1.6;
}

.container {
  min-height: 100vh;
  display: flex;
  justify-content: center;
  align-items: flex-start;
  padding: 40px 20px;
}

.card {
  background: white;
  border-radius: 12px;
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
  padding: 32px;
  width: 100%;
  max-width: 600px;
}

h1 {
  font-size: 24px;
  font-weight: 600;
  margin-bottom: 24px;
  color: #1a1a1a;
}

h2 {
  font-size: 18px;
  font-weight: 600;
  margin-bottom: 16px;
  color: #1a1a1a;
}

.form-group {
  margin-bottom: 24px;
}

label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  margin-bottom: 8px;
  color: #555;
}

input {
  width: 100%;
  padding: 12px;
  border: 1px solid #ddd;
  border-radius: 8px;
  font-size: 14px;
  transition: border-color 0.2s;
}

input:focus {
  outline: none;
  border-color: #4f46e5;
}

.items-section {
  margin-bottom: 24px;
}

.item-row {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
}

.item-name {
  flex: 2;
}

.item-price {
  flex: 1;
}

.item-quantity {
  width: 80px;
  flex: none;
}

button {
  padding: 12px 16px;
  border: none;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background-color 0.2s, opacity 0.2s;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.btn-remove {
  background-color: #fee2e2;
  color: #dc2626;
}

.btn-remove:hover:not(:disabled) {
  background-color: #fecaca;
}

.btn-add {
  background-color: #e0e7ff;
  color: #4f46e5;
  width: 100%;
  margin-top: 8px;
}

.btn-add:hover {
  background-color: #c7d2fe;
}

.btn-submit {
  background-color: #4f46e5;
  color: white;
  width: 100%;
  padding: 14px;
  font-size: 16px;
}

.btn-submit:hover:not(:disabled) {
  background-color: #4338ca;
}

.error {
  margin-top: 16px;
  padding: 12px;
  background-color: #fee2e2;
  border-radius: 8px;
  color: #dc2626;
  font-size: 14px;
}

.result {
  margin-top: 24px;
  padding: 20px;
  background-color: #f0fdf4;
  border-radius: 8px;
  border: 1px solid #86efac;
}

.result h2 {
  color: #166534;
  margin-bottom: 12px;
}

.result-id {
  font-size: 12px;
  color: #666;
  margin-bottom: 16px;
  font-family: monospace;
}

.result-items {
  margin-bottom: 16px;
  padding-bottom: 16px;
  border-bottom: 1px solid #d1fae5;
}

.result-item {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  padding: 4px 0;
}

.result-totals {
  margin-bottom: 12px;
}

.result-row {
  display: flex;
  justify-content: space-between;
  padding: 6px 0;
  font-size: 14px;
}

.result-row.total {
  font-weight: 600;
  font-size: 18px;
  border-top: 1px solid #d1fae5;
  padding-top: 12px;
  margin-top: 8px;
}

.result-date {
  font-size: 12px;
  color: #666;
  text-align: right;
}
```

---

## Task 15: Create Frontend Dockerfile

**Files:**
- Create: `frontend/Dockerfile`
- Create: `frontend/.dockerignore`
- Create: `frontend/nginx.conf`

- [ ] **Step 1: Create Dockerfile**

Create `frontend/Dockerfile`:

```dockerfile
FROM node:20-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

ARG VITE_API_BASE_URL
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL

RUN npm run build

FROM nginx:alpine

COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
```

- [ ] **Step 2: Create nginx.conf**

Create `frontend/nginx.conf`:

```nginx
server {
    listen 80;
    server_name localhost;
    root /usr/share/nginx/html;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
```

- [ ] **Step 3: Create .dockerignore**

Create `frontend/.dockerignore`:

```
node_modules
dist
.git
*.log
```

---

## Task 16: Create Docker Compose

**Files:**
- Create: `docker-compose.yml`

- [ ] **Step 1: Create docker-compose.yml**

Create `docker-compose.yml`:

```yaml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: checkout-postgres
    environment:
      POSTGRES_USER: postgres
      POSTGRES_PASSWORD: postgres
      POSTGRES_DB: checkout
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U postgres"]
      interval: 5s
      timeout: 5s
      retries: 5

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    container_name: checkout-backend
    environment:
      DATABASE_URL: postgresql://postgres:postgres@postgres:5432/checkout?schema=public
      API_TOKEN: my-secret-token-123
      PORT: 3000
      CORS_ORIGIN: http://localhost:8080
    ports:
      - "3000:3000"
    depends_on:
      postgres:
        condition: service_healthy
    restart: unless-stopped

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      args:
        VITE_API_BASE_URL: http://localhost:3000
    container_name: checkout-frontend
    ports:
      - "8080:80"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  postgres_data:
```

---

## Task 17: Create Prisma Migration

**Files:**
- Create: `backend/prisma/migrations/` (generated)

- [ ] **Step 1: Create initial migration**

This step requires PostgreSQL to be running. Run:

```bash
cd /Users/nakahara/Documents/simple-checkout-service/backend
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/checkout?schema=public" npx prisma migrate dev --name init
```

If PostgreSQL is not running locally, the migration will be created when `docker compose up` runs.

---

## Task 18: Create README

**Files:**
- Create: `README.md`

- [ ] **Step 1: Create comprehensive README**

Create `README.md`:

```markdown
# Simple Checkout Service

A technical interview challenge MVP that demonstrates a clean, stateless checkout API with PostgreSQL persistence, Bearer token authentication, and a minimal React UI.

## Requirements Covered

- [x] Single endpoint: POST /checkout
- [x] Request accepts items with name, unit_price, quantity
- [x] Calculates subtotal, taxes (13%), discount (10% if subtotal > $100), total
- [x] Returns calculated totals with checkout ID and timestamp
- [x] PostgreSQL persistence for all checkouts
- [x] Bearer token authentication
- [x] Input validation
- [x] Distributed architecture support
- [x] Minimal React UI (bonus)
- [x] Docker Compose for local development
- [x] Unit and E2E tests

## Tech Stack

| Layer | Technology |
|-------|------------|
| Backend | Node.js, TypeScript, NestJS |
| Database | PostgreSQL |
| ORM | Prisma |
| Frontend | React, Vite, TypeScript |
| Testing | Jest, Supertest |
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

Simple Bearer token authentication via the `API_TOKEN` environment variable.

**Why this approach?**
- Minimal complexity for MVP
- No user management required
- Easy to test and debug
- Trivial to upgrade to JWT/OAuth later

**Request format:**
```
Authorization: Bearer <token>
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

### Successful checkout (no discount)

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer my-secret-token-123" \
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
  -H "Authorization: Bearer my-secret-token-123" \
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

### Invalid token

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer wrong-token" \
  -d '{"items": [{"name": "Test", "unit_price": 10, "quantity": 1}]}'
```

Response (401):
```json
{
  "statusCode": 401,
  "message": "Invalid token"
}
```

### Invalid payload

```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer my-secret-token-123" \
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

Default API token: `my-secret-token-123`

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
npm install
npm test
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
```

Run migrations and tests:
```bash
cd backend
npx prisma migrate deploy
npm run test:e2e
```

## Future Improvements

### Authentication
- JWT tokens with expiration
- OAuth 2.0 integration
- API key rotation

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

Built as a technical interview challenge demonstrating clean architecture, TDD, and production-ready practices.
```

---

## Task 19: Verify Everything Works

- [ ] **Step 1: Build and start all services**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service && docker compose up --build
```

Expected: All services start successfully.

- [ ] **Step 2: Test the API with curl**

Run:
```bash
curl -X POST http://localhost:3000/checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer my-secret-token-123" \
  -d '{"items": [{"name": "Test Item", "unit_price": 25, "quantity": 4}]}'
```

Expected: 200 response with calculated totals.

- [ ] **Step 3: Verify frontend loads**

Open http://localhost:8080 in browser.

Expected: Checkout form displays correctly.

- [ ] **Step 4: Run unit tests**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service/backend && npm test
```

Expected: All unit tests pass.

- [ ] **Step 5: Run E2E tests (with Docker PostgreSQL running)**

Run:
```bash
cd /Users/nakahara/Documents/simple-checkout-service/backend && npm run test:e2e
```

Expected: All E2E tests pass.
