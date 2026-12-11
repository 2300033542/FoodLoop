import { describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import './setup.js';

const app = createApp();

function extractCookieValue(setCookieHeaders, cookieName) {
  if (!setCookieHeaders) return '';
  for (const raw of setCookieHeaders) {
    if (raw.startsWith(`${cookieName}=`)) {
      return raw.split(';')[0].split('=')[1];
    }
  }
  return '';
}

describe('Authentication, Security & RBAC', () => {
  it('registers a donor with HTTP-only cookie and blocks self-registration as admin', async () => {
    const adminAttempt = await request(app).post('/api/auth/register').send({
      name: 'Sneaky Admin',
      email: 'admin@test.local',
      password: 'Password123',
      role: 'admin',
    });
    expect(adminAttempt.status).toBe(400);

    const res = await request(app).post('/api/auth/register').send({
      name: 'Donor One',
      email: 'donor1@test.local',
      password: 'Password123',
      role: 'donor',
      city: 'Hyderabad',
    });
    expect(res.status).toBe(201);
    expect(res.body.data.user.role).toBe('donor');
    expect(res.body.data.user.passwordHash).toBeUndefined();
    const cookies = res.headers['set-cookie'];
    expect(cookies.some((c) => c.includes('foodloop_token=') && c.includes('HttpOnly'))).toBe(true);
  });

  it('rejects invalid login credentials and enforces CSRF on cookie-authenticated mutations', async () => {
    const agent = request.agent(app);
    await agent.post('/api/auth/register').send({
      name: 'Donor Two',
      email: 'donor2@test.local',
      password: 'Password123',
      role: 'donor',
    });

    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'donor2@test.local',
      password: 'WrongPassword1',
    });
    expect(badLogin.status).toBe(401);

    // Mutation without x-csrf-token header should fail with 403
    const noCsrf = await agent.patch('/api/auth/profile').send({ city: 'Chennai' });
    expect(noCsrf.status).toBe(403);
    expect(noCsrf.body.error.code).toBe('CSRF_INVALID');
  });

  it('enforces role-based access control and admin-only routes', async () => {
    const ngoAgent = request.agent(app);
    const ngoReg = await ngoAgent.post('/api/auth/register').send({
      name: 'NGO User',
      email: 'ngo@test.local',
      password: 'Password123',
      role: 'ngo',
    });
    const csrf = extractCookieValue(ngoReg.headers['set-cookie'], 'foodloop_csrf');

    const createDonation = await ngoAgent
      .post('/api/donations')
      .set('x-csrf-token', csrf)
      .send({ foodName: 'Rice' });
    expect(createDonation.status).toBe(403);

    const adminOverview = await ngoAgent.get('/api/admin/overview');
    expect(adminOverview.status).toBe(403);

    // Seeded admin can access admin overview
    const hash = await bcrypt.hash('AdminPass123', 10);
    await User.create({
      name: 'Admin User',
      email: 'seeded.admin@test.local',
      passwordHash: hash,
      role: 'admin',
    });

    const adminAgent = request.agent(app);
    await adminAgent.post('/api/auth/login').send({
      email: 'seeded.admin@test.local',
      password: 'AdminPass123',
    });
    const okOverview = await adminAgent.get('/api/admin/overview');
    expect(okOverview.status).toBe(200);
    expect(okOverview.body.data.stats.totalUsers).toBe(2);
  });
});
