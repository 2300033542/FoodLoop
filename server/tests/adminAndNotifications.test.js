import { describe, expect, it } from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import { createApp } from '../src/app.js';
import { User } from '../src/models/User.js';
import './setup.js';

const app = createApp();

function getCsrf(res) {
  const cookies = res.headers['set-cookie'] || [];
  for (const raw of cookies) {
    if (raw.startsWith('foodloop_csrf=')) {
      return raw.split(';')[0].split('=')[1];
    }
  }
  return '';
}

describe('Password Invalidation, Notifications, Reports & Admin Controls', () => {
  it('invalidates prior sessions when password changes and manages notifications/reports', async () => {
    const donorAgent1 = request.agent(app);
    const reg = await donorAgent1.post('/api/auth/register').send({
      name: 'Donor Alpha',
      email: 'alpha@test.local',
      password: 'Password123',
      role: 'donor',
    });
    const csrf1 = getCsrf(reg);

    // Second session for same user
    const donorAgent2 = request.agent(app);
    await donorAgent2.post('/api/auth/login').send({
      email: 'alpha@test.local',
      password: 'Password123',
    });

    // Session 1 changes password -> increments tokenVersion
    const pwRes = await donorAgent1
      .patch('/api/auth/password')
      .set('x-csrf-token', csrf1)
      .send({ currentPassword: 'Password123', newPassword: 'NewPassword456' });
    expect(pwRes.status).toBe(200);

    // Session 2's older JWT should now be rejected
    const staleMe = await donorAgent2.get('/api/auth/me');
    expect(staleMe.status).toBe(401);

    // Create a donation and have an NGO submit a request + report
    const csrf1Updated = getCsrf(pwRes);
    const created = await donorAgent1
      .post('/api/donations')
      .set('x-csrf-token', csrf1Updated)
      .send({
        foodName: 'Packaged Biscuits',
        category: 'packaged_food',
        description: 'Unopened cartons of biscuits.',
        quantity: 10,
        quantityUnit: 'boxes',
        preparationTime: new Date(Date.now() - 3600000).toISOString(),
        collectionDeadline: new Date(Date.now() + 7200000).toISOString(),
        pickupArea: 'Gachibowli',
        pickupAddress: 'Tower B, Gachibowli',
        storageInfo: 'room_temp',
        allergenStatus: 'known',
        allergens: ['Gluten'],
        contactName: 'Alpha',
        contactPhone: '9000012345',
        safetyDeclarationAccepted: true,
      });
    const donationId = created.body.data.donation.id;

    const ngoAgent = request.agent(app);
    const ngoReg = await ngoAgent.post('/api/auth/register').send({
      name: 'NGO Beta',
      email: 'beta@test.local',
      password: 'Password123',
      role: 'ngo',
    });
    const ngoCsrf = getCsrf(ngoReg);

    await ngoAgent
      .post(`/api/donations/${donationId}/requests`)
      .set('x-csrf-token', ngoCsrf)
      .send({ requestedQuantity: 5, message: 'Can pick up today' });

    // Donor receives notification and marks all read
    const notifList = await donorAgent1.get('/api/notifications');
    expect(notifList.status).toBe(200);
    expect(notifList.body.data.unreadCount).toBe(1);

    const markAll = await donorAgent1
      .patch('/api/notifications/read-all')
      .set('x-csrf-token', csrf1Updated);
    expect(markAll.status).toBe(200);

    const afterRead = await donorAgent1.get('/api/notifications');
    expect(afterRead.body.data.unreadCount).toBe(0);

    // NGO reports listing and Admin reviews it
    const reportRes = await ngoAgent
      .post(`/api/donations/${donationId}/report`)
      .set('x-csrf-token', ngoCsrf)
      .send({ reason: 'Quantity check needed', details: 'Verify box count' });
    expect(reportRes.status).toBe(201);

    const adminHash = await bcrypt.hash('AdminPass123', 10);
    await User.create({
      name: 'Sys Admin',
      email: 'sysadmin@test.local',
      passwordHash: adminHash,
      role: 'admin',
    });

    const adminAgent = request.agent(app);
    const adminLogin = await adminAgent.post('/api/auth/login').send({
      email: 'sysadmin@test.local',
      password: 'AdminPass123',
    });
    const adminCsrf = getCsrf(adminLogin);

    const reports = await adminAgent.get('/api/admin/reports');
    expect(reports.status).toBe(200);
    expect(reports.body.data.donations).toHaveLength(1);
    const reportId = reports.body.data.donations[0].reports[0]._id;

    const reviewed = await adminAgent
      .patch(`/api/admin/reports/${donationId}/${reportId}`)
      .set('x-csrf-token', adminCsrf)
      .send({ status: 'Reviewed' });
    expect(reviewed.status).toBe(200);
    expect(reviewed.body.data.report.status).toBe('Reviewed');
  });
});
