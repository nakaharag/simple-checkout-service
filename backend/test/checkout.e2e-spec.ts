import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('POST /checkout (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let accessToken: string;
  const API_KEY = 'test-token-123';

  beforeAll(async () => {
    process.env.API_TOKEN = API_KEY;
    process.env.JWT_SECRET = 'test-jwt-secret';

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

    // Get JWT token for authenticated requests
    const tokenResponse = await request(app.getHttpServer())
      .post('/auth/token')
      .send({ api_key: API_KEY });
    accessToken = tokenResponse.body.access_token;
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
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ items: [] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for missing items', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({});

      expect(response.status).toBe(400);
    });

    it('should return 400 for empty item name', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ items: [{ name: '', unit_price: 10, quantity: 1 }] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for negative unit_price', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ items: [{ name: 'Test', unit_price: -10, quantity: 1 }] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for zero quantity', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ items: [{ name: 'Test', unit_price: 10, quantity: 0 }] });

      expect(response.status).toBe(400);
    });

    it('should return 400 for non-integer quantity', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${accessToken}`)
        .send({ items: [{ name: 'Test', unit_price: 10, quantity: 1.5 }] });

      expect(response.status).toBe(400);
    });
  });

  describe('Checkout calculation', () => {
    it('should calculate checkout without discount (subtotal <= 100)', async () => {
      const response = await request(app.getHttpServer())
        .post('/checkout')
        .set('Authorization', `Bearer ${accessToken}`)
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
        .set('Authorization', `Bearer ${accessToken}`)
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
        .set('Authorization', `Bearer ${accessToken}`)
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
        .set('Authorization', `Bearer ${accessToken}`)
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
