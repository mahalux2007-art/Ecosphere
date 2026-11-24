import request from 'supertest';
import { startTestDB, stopTestDB, clearCollections, getApp } from './helpers/testServer.js';

let app;

beforeAll(async () => {
  await startTestDB();
  app = await getApp();
});

afterEach(async () => {
  await clearCollections();
});

afterAll(async () => {
  await stopTestDB();
});

async function registerAndLogin(email) {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Listing User', email, password: 'Password1' });
  return res.body.data.token;
}

const validListing = {
  title: 'Used chemistry textbook',
  description: 'Great condition, used for one semester only.',
  category: 'Books',
  condition: 'Good',
  listingType: 'Free',
};

describe('Listing CRUD, interest and status transitions', () => {
  it('creates a listing as Available', async () => {
    const token = await registerAndLogin('owner@stateu.edu');
    const res = await request(app).post('/api/listings').set('Authorization', `Bearer ${token}`).send(validListing);
    expect(res.status).toBe(201);
    expect(res.body.data.listing.status).toBe('Available');
  });

  it('prevents the owner from expressing interest in their own listing', async () => {
    const token = await registerAndLogin('owner2@stateu.edu');
    const create = await request(app).post('/api/listings').set('Authorization', `Bearer ${token}`).send(validListing);
    const id = create.body.data.listing._id;

    const res = await request(app).post(`/api/listings/${id}/interest`).set('Authorization', `Bearer ${token}`);
    expect(res.status).toBe(400);
  });

  it('toggles interest for another user without duplication', async () => {
    const ownerToken = await registerAndLogin('owner3@stateu.edu');
    const interestedToken = await registerAndLogin('interested@stateu.edu');

    const create = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(validListing);
    const id = create.body.data.listing._id;

    const first = await request(app).post(`/api/listings/${id}/interest`).set('Authorization', `Bearer ${interestedToken}`);
    expect(first.body.data.interested).toBe(true);

    const second = await request(app).post(`/api/listings/${id}/interest`).set('Authorization', `Bearer ${interestedToken}`);
    expect(second.body.data.interested).toBe(false);
  });

  it('only the owner can change listing status, following valid transitions', async () => {
    const ownerToken = await registerAndLogin('owner4@stateu.edu');
    const otherToken = await registerAndLogin('rando@stateu.edu');

    const create = await request(app)
      .post('/api/listings')
      .set('Authorization', `Bearer ${ownerToken}`)
      .send(validListing);
    const id = create.body.data.listing._id;

    const forbidden = await request(app)
      .patch(`/api/listings/${id}/status`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ status: 'Reserved' });
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .patch(`/api/listings/${id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'Reserved' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.listing.status).toBe('Reserved');

    const complete = await request(app)
      .patch(`/api/listings/${id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'Completed' });
    expect(complete.status).toBe(200);

    const invalid = await request(app)
      .patch(`/api/listings/${id}/status`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ status: 'Available' });
    expect(invalid.status).toBe(409);
  });
});
