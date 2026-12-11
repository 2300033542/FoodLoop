import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { Donation } from '../src/models/Donation.js';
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

async function registerAgent(userPayload) {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/register').send(userPayload);
  return { agent, csrf: getCsrf(res), user: res.body.data.user };
}

function validDonationPayload(overrides = {}) {
  const now = Date.now();
  return {
    foodName: 'Vegetable Biryani',
    category: 'cooked_meals',
    description: 'Fresh surplus meals packed in clean steel containers.',
    quantity: 20,
    quantityUnit: 'portions',
    preparationTime: new Date(now - 30 * 60 * 1000).toISOString(),
    collectionDeadline: new Date(now + 4 * 60 * 60 * 1000).toISOString(),
    pickupArea: 'Madhapur, Hyderabad',
    pickupAddress: 'Plot 42, HiTech Road, Madhapur',
    pickupInstructions: 'Call at security desk',
    storageInfo: 'hot_hold',
    allergenStatus: 'none_declared',
    allergens: [],
    contactName: 'Donor Contact',
    contactPhone: '+91-99999-00000',
    safetyDeclarationAccepted: true,
    ...overrides,
  };
}

describe('Donations, Requests, Concurrency, Pickup & Expiry Workflows', () => {
  it('validates donation creation, hides private details from guests, and blocks unauthorized edits', async () => {
    const donor1 = await registerAgent({
      name: 'Donor One',
      email: 'd1@test.local',
      password: 'Password123',
      role: 'donor',
    });
    const donor2 = await registerAgent({
      name: 'Donor Two',
      email: 'd2@test.local',
      password: 'Password123',
      role: 'donor',
    });

    // Reject missing safety declaration
    const invalidRes = await donor1.agent
      .post('/api/donations')
      .set('x-csrf-token', donor1.csrf)
      .send(validDonationPayload({ safetyDeclarationAccepted: false }));
    expect(invalidRes.status).toBe(400);

    // Reject deadline before preparation time
    const badTimeRes = await donor1.agent
      .post('/api/donations')
      .set('x-csrf-token', donor1.csrf)
      .send(
        validDonationPayload({
          preparationTime: new Date(Date.now() + 5 * 60 * 60 * 1000).toISOString(),
          collectionDeadline: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
        })
      );
    expect(badTimeRes.status).toBe(400);

    // Create valid donation
    const createRes = await donor1.agent
      .post('/api/donations')
      .set('x-csrf-token', donor1.csrf)
      .send(validDonationPayload());
    expect(createRes.status).toBe(201);
    const donationId = createRes.body.data.donation.id;

    // Guest view masks private address and phone
    const guestDetail = await request(app).get(`/api/donations/${donationId}`);
    expect(guestDetail.status).toBe(200);
    expect(guestDetail.body.data.donation.pickupAddress).toBeNull();
    expect(guestDetail.body.data.donation.contactPhone).toBeNull();

    // Unrelated donor cannot edit
    const unauthEdit = await donor2.agent
      .patch(`/api/donations/${donationId}`)
      .set('x-csrf-token', donor2.csrf)
      .send({ foodName: 'Tampered Name' });
    expect(unauthEdit.status).toBe(403);
  });

  it('prevents duplicate requests, handles concurrent approvals atomically, and completes delivery lifecycle', async () => {
    const donor = await registerAgent({
      name: 'Donor',
      email: 'donor@flow.local',
      password: 'Password123',
      role: 'donor',
    });
    const ngo1 = await registerAgent({
      name: 'NGO One',
      email: 'ngo1@flow.local',
      password: 'Password123',
      role: 'ngo',
      organizationName: 'Hope NGO',
    });
    const ngo2 = await registerAgent({
      name: 'NGO Two',
      email: 'ngo2@flow.local',
      password: 'Password123',
      role: 'ngo',
      organizationName: 'Care NGO',
    });
    const vol1 = await registerAgent({
      name: 'Vol One',
      email: 'vol1@flow.local',
      password: 'Password123',
      role: 'volunteer',
    });
    const vol2 = await registerAgent({
      name: 'Vol Two',
      email: 'vol2@flow.local',
      password: 'Password123',
      role: 'volunteer',
    });

    const created = await donor.agent
      .post('/api/donations')
      .set('x-csrf-token', donor.csrf)
      .send(validDonationPayload());
    const donationId = created.body.data.donation.id;

    // NGO 1 requests food
    const req1 = await ngo1.agent
      .post(`/api/donations/${donationId}/requests`)
      .set('x-csrf-token', ngo1.csrf)
      .send({ requestedQuantity: 10, message: 'Ready to collect' });
    expect(req1.status).toBe(201);

    // Duplicate request from NGO 1 fails
    const dupReq = await ngo1.agent
      .post(`/api/donations/${donationId}/requests`)
      .set('x-csrf-token', ngo1.csrf)
      .send({ requestedQuantity: 5 });
    expect(dupReq.status).toBe(409);

    // NGO 2 also requests food
    const req2 = await ngo2.agent
      .post(`/api/donations/${donationId}/requests`)
      .set('x-csrf-token', ngo2.csrf)
      .send({ requestedQuantity: 15 });
    expect(req2.status).toBe(201);

    // Concurrent approval race: only one approval succeeds
    const [app1, app2] = await Promise.all([
      donor.agent.post(`/api/requests/${req1.body.data.request._id}/approve`).set('x-csrf-token', donor.csrf),
      donor.agent.post(`/api/requests/${req2.body.data.request._id}/approve`).set('x-csrf-token', donor.csrf),
    ]);

    const statuses = [app1.status, app2.status].sort();
    expect(statuses).toEqual([200, 409]);

    const winnerApprove = app1.status === 200 ? app1 : app2;
    const deliveryId = winnerApprove.body.data.delivery._id;
    const winningNgo = app1.status === 200 ? ngo1 : ngo2;

    // Concurrent volunteer pickup race: only one volunteer can accept
    const [pick1, pick2] = await Promise.all([
      vol1.agent.post(`/api/deliveries/${deliveryId}/accept`).set('x-csrf-token', vol1.csrf),
      vol2.agent.post(`/api/deliveries/${deliveryId}/accept`).set('x-csrf-token', vol2.csrf),
    ]);
    expect([pick1.status, pick2.status].sort()).toEqual([200, 409]);
    const assignedVol = pick1.status === 200 ? vol1 : vol2;

    // Invalid transition: cannot jump straight to Delivered before Collected
    const invalidJump = await assignedVol.agent
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('x-csrf-token', assignedVol.csrf)
      .send({ status: 'Delivered' });
    expect(invalidJump.status).toBe(400);

    // Valid transition: Assigned -> Collected -> Delivered -> Completed
    const collected = await assignedVol.agent
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('x-csrf-token', assignedVol.csrf)
      .send({ status: 'Collected' });
    expect(collected.status).toBe(200);

    const delivered = await assignedVol.agent
      .patch(`/api/deliveries/${deliveryId}/status`)
      .set('x-csrf-token', assignedVol.csrf)
      .send({ status: 'Delivered' });
    expect(delivered.status).toBe(200);

    const confirmed = await winningNgo.agent
      .post(`/api/deliveries/${deliveryId}/confirm`)
      .set('x-csrf-token', winningNgo.csrf)
      .send({ notes: 'Received safely' });
    expect(confirmed.status).toBe(200);
    expect(confirmed.body.data.delivery.status).toBe('Completed');

    // Completed donation cannot be cancelled
    const cancelCompleted = await donor.agent
      .post(`/api/donations/${donationId}/cancel`)
      .set('x-csrf-token', donor.csrf)
      .send({ reason: 'Too late' });
    expect(cancelCompleted.status).toBe(400);

    // Analytics reflects completed donation quantity
    const analytics = await donor.agent.get('/api/analytics');
    expect(analytics.status).toBe(200);
    expect(analytics.body.data.summary.completedDonations).toBe(1);
    expect(analytics.body.data.quantityDistributedByUnit[0]).toMatchObject({
      unit: 'portions',
      totalQuantity: 20,
    });
  });

  it('expires past-deadline donations and supports search and pagination', async () => {
    const donor = await registerAgent({
      name: 'Donor Search',
      email: 'search@test.local',
      password: 'Password123',
      role: 'donor',
    });
    const ngo = await registerAgent({
      name: 'NGO Search',
      email: 'ngosearch@test.local',
      password: 'Password123',
      role: 'ngo',
    });

    // Insert a donation directly with a past collectionDeadline to simulate time expiry
    const expiredDoc = await Donation.create({
      donor: donor.user.id,
      foodName: 'Expired Salad',
      category: 'fresh_produce',
      description: 'Leftover salad greens.',
      quantity: 5,
      quantityUnit: 'kg',
      preparationTime: new Date(Date.now() - 10 * 60 * 60 * 1000),
      collectionDeadline: new Date(Date.now() - 60 * 1000),
      pickupArea: 'Kukatpally',
      pickupAddress: 'Street 1, Kukatpally',
      storageInfo: 'refrigerated',
      allergenStatus: 'none_declared',
      contactName: 'Donor',
      contactPhone: '9000000000',
      safetyDeclarationAccepted: true,
      status: 'Available',
    });

    // Requesting expired donation fails and transitions it to Expired
    const reqExpired = await ngo.agent
      .post(`/api/donations/${expiredDoc._id}/requests`)
      .set('x-csrf-token', ngo.csrf)
      .send({ requestedQuantity: 2 });
    expect(reqExpired.status).toBe(400);

    // Create 3 active donations for search & pagination
    await donor.agent
      .post('/api/donations')
      .set('x-csrf-token', donor.csrf)
      .send(validDonationPayload({ foodName: 'Artisan Bread' }));
    await donor.agent
      .post('/api/donations')
      .set('x-csrf-token', donor.csrf)
      .send(validDonationPayload({ foodName: 'Fresh Apples', category: 'fresh_produce' }));
    await donor.agent
      .post('/api/donations')
      .set('x-csrf-token', donor.csrf)
      .send(validDonationPayload({ foodName: 'Banana Bread' }));

    const searchBread = await request(app).get('/api/donations?search=Bread&limit=1&page=1');
    expect(searchBread.status).toBe(200);
    expect(searchBread.body.data.items).toHaveLength(1);
    expect(searchBread.body.data.pagination.total).toBe(2);
    expect(searchBread.body.data.pagination.totalPages).toBe(2);
  });
});
