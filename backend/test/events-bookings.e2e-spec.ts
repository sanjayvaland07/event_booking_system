import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import * as bcrypt from 'bcryptjs';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/app.setup.js';
import { EventCategory, UserRole } from '../src/generated/prisma/enums.js';
import { PrismaService } from '../src/prisma/prisma.service.js';

describe('Events & Bookings (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  const userEmail = 'e2e-buyer@example.com';
  const otherUserEmail = 'e2e-other@example.com';
  const adminEmail = 'e2e-events-admin@example.com';
  const eventCodePrefix = 'E2E-EVT-';

  let userToken: string;
  let otherUserToken: string;
  let adminToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApp(app);
    await app.init();

    prisma = app.get(PrismaService);
  });

  async function cleanup() {
    await prisma.booking.deleteMany({
      where: {
        OR: [
          { user: { email: { in: [userEmail, otherUserEmail, adminEmail] } } },
          { event: { eventCode: { startsWith: eventCodePrefix } } },
        ],
      },
    });
    await prisma.event.deleteMany({
      where: { eventCode: { startsWith: eventCodePrefix } },
    });
    await prisma.user.deleteMany({
      where: { email: { in: [userEmail, otherUserEmail, adminEmail] } },
    });
  }

  beforeEach(async () => {
    await cleanup();

    const userRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Buyer', email: userEmail, password: 'Password123!' })
      .expect(201);
    userToken = userRes.body.accessToken;

    const otherRes = await request(app.getHttpServer())
      .post('/api/auth/register')
      .send({ name: 'Other', email: otherUserEmail, password: 'Password123!' })
      .expect(201);
    otherUserToken = otherRes.body.accessToken;

    const adminHash = await bcrypt.hash('AdminPass123!', 10);
    await prisma.user.create({
      data: {
        name: 'Events Admin',
        email: adminEmail,
        passwordHash: adminHash,
        role: UserRole.admin,
      },
    });

    const adminRes = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ email: adminEmail, password: 'AdminPass123!' })
      .expect(200);
    adminToken = adminRes.body.accessToken;
  });

  afterAll(async () => {
    await cleanup();
    await app.close();
  });

  it('enforces admin-only event creation, unique eventCode, search, update, add-seats, and soft delete', async () => {
    const futureStartsAt = new Date(
      Date.now() + 5 * 24 * 60 * 60 * 1000,
    ).toISOString();

    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send({
        eventCode: `${eventCodePrefix}001`,
        name: 'Unauthorized Event',
        venue: 'Hall',
        category: EventCategory.concert,
        startsAt: futureStartsAt,
        ticketPrice: 40,
        seatsAvailable: 10,
      })
      .expect(403);

    const createRes = await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: ` ${eventCodePrefix}001 `,
        name: 'Synthwave Live',
        venue: 'Grand Hall',
        category: EventCategory.concert,
        startsAt: futureStartsAt,
        ticketPrice: 75.5,
        seatsAvailable: 20,
      })
      .expect(201);

    const eventId = createRes.body.id;
    expect(createRes.body.eventCode).toBe(`${eventCodePrefix}001`);

    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `${eventCodePrefix.toLowerCase()}001`,
        name: 'Duplicate Code',
        venue: 'Grand Hall',
        category: EventCategory.concert,
        startsAt: futureStartsAt,
        ticketPrice: 30,
        seatsAvailable: 10,
      })
      .expect(409);

    const listRes = await request(app.getHttpServer())
      .get('/api/events')
      .query({ page: 1, limit: 10 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(
      listRes.body.items.some((e: { id: string }) => e.id === eventId),
    ).toBe(true);
    expect(listRes.body.meta).toMatchObject({
      page: 1,
      limit: 10,
      hasPreviousPage: false,
    });

    const searchRes = await request(app.getHttpServer())
      .get('/api/events/search')
      .query({
        name: 'synth',
        category: EventCategory.concert,
        minPrice: 50,
        page: 1,
        limit: 10,
      })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(
      searchRes.body.items.some((e: { id: string }) => e.id === eventId),
    ).toBe(true);
    expect(searchRes.body.meta.total).toBeGreaterThanOrEqual(1);

    // Update rejects seatsAvailable in payload to protect booking concurrency
    await request(app.getHttpServer())
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Updated', seatsAvailable: 999 })
      .expect(400);

    const updateRes = await request(app.getHttpServer())
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Synthwave Live Tour', ticketPrice: 80 })
      .expect(200);
    expect(updateRes.body.name).toBe('Synthwave Live Tour');
    expect(updateRes.body.seatsAvailable).toBe(20);

    const addSeatsRes = await request(app.getHttpServer())
      .post(`/api/events/${eventId}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 30 })
      .expect(200);
    expect(addSeatsRes.body.seatsAvailable).toBe(50);

    await request(app.getHttpServer())
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .expect(200);

    // Code of a deleted event can be reused
    await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `${eventCodePrefix}001`,
        name: 'Reused Code Show',
        venue: 'Grand Hall',
        category: EventCategory.concert,
        startsAt: futureStartsAt,
        ticketPrice: 60,
        seatsAvailable: 15,
      })
      .expect(201);
  });

  it('books tickets atomically, rejects invalid/past/over-capacity bookings, lists my bookings, and cancels once by owner', async () => {
    const futureStartsAt = new Date(
      Date.now() + 4 * 24 * 60 * 60 * 1000,
    ).toISOString();
    const pastStartsAt = new Date(Date.now() - 60 * 60 * 1000).toISOString();

    const eventRes = await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `${eventCodePrefix}BOOK1`,
        name: 'Tech Summit',
        venue: 'Expo Center',
        category: EventCategory.conference,
        startsAt: futureStartsAt,
        ticketPrice: 120,
        seatsAvailable: 5,
      })
      .expect(201);
    const eventId = eventRes.body.id;

    const pastEventRes = await request(app.getHttpServer())
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: `${eventCodePrefix}PAST1`,
        name: 'Past Expo',
        venue: 'Old Hall',
        category: EventCategory.conference,
        startsAt: pastStartsAt,
        ticketPrice: 50,
        seatsAvailable: 10,
      })
      .expect(201);

    // Reject decimal and over-capacity and past event
    await request(app.getHttpServer())
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1.5 })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 6 })
      .expect(400);

    await request(app.getHttpServer())
      .post(`/api/events/${pastEventRes.body.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 1 })
      .expect(400);

    // Valid booking
    const bookRes = await request(app.getHttpServer())
      .post(`/api/events/${eventId}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 })
      .expect(201);

    expect(bookRes.body.tickets).toBe(2);
    expect(bookRes.body.unitPrice).toBe(120);
    expect(bookRes.body.totalPrice).toBe(240);
    expect(bookRes.body.status).toBe('confirmed');
    const bookingId = bookRes.body.id;

    // My bookings (paginated)
    const myBookingsRes = await request(app.getHttpServer())
      .get('/api/bookings/me')
      .query({ page: 1, limit: 10 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(myBookingsRes.body.items).toHaveLength(1);
    expect(myBookingsRes.body.items[0].id).toBe(bookingId);
    expect(myBookingsRes.body.meta).toEqual({
      page: 1,
      limit: 10,
      total: 1,
      totalPages: 1,
      hasNextPage: false,
      hasPreviousPage: false,
    });

    // Other user cannot cancel
    await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`)
      .expect(403);

    // Owner cancels -> seats restored to 5
    const cancelRes = await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(cancelRes.body.status).toBe('cancelled');
    expect(cancelRes.body.updatedSeatsAvailable).toBe(5);

    // Cannot cancel twice
    await request(app.getHttpServer())
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`)
      .expect(400);
  });

  it('paginates upcoming events across multiple pages', async () => {
    const dayMs = 24 * 60 * 60 * 1000;
    for (let i = 1; i <= 3; i++) {
      await request(app.getHttpServer())
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          eventCode: `${eventCodePrefix}PG${i}`,
          name: `Paginated Event ${i}`,
          venue: 'Main Hall',
          category: EventCategory.workshop,
          startsAt: new Date(Date.now() + i * dayMs).toISOString(),
          ticketPrice: 20 * i,
          seatsAvailable: 25,
        })
        .expect(201);
    }

    const page1 = await request(app.getHttpServer())
      .get('/api/events')
      .query({ page: 1, limit: 2 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.meta).toMatchObject({
      page: 1,
      limit: 2,
      hasNextPage: true,
      hasPreviousPage: false,
    });

    const page2 = await request(app.getHttpServer())
      .get('/api/events')
      .query({ page: 2, limit: 2 })
      .set('Authorization', `Bearer ${userToken}`)
      .expect(200);
    expect(page2.body.items.length).toBeGreaterThanOrEqual(1);
    expect(page2.body.meta.page).toBe(2);
    expect(page2.body.meta.hasPreviousPage).toBe(true);
  });
});
