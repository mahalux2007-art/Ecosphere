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
    .send({ name: 'Initiative User', email, password: 'Password1' });
  return res.body.data.token;
}

function futureDate(days = 5) {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString();
}

describe('Initiative join/leave and capacity', () => {
  it('lets a user join and then leave an initiative', async () => {
    const creatorToken = await registerAndLogin('creator@stateu.edu');
    const joinerToken = await registerAndLogin('joiner@stateu.edu');

    const create = await request(app)
      .post('/api/initiatives')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        title: 'Campus Clean-Up Day',
        description: 'A morning spent cleaning up litter around the quad.',
        location: 'Main Quad',
        eventDate: futureDate(),
        maxParticipants: 2,
      });
    const id = create.body.data.initiative._id;

    const join = await request(app).post(`/api/initiatives/${id}/join`).set('Authorization', `Bearer ${joinerToken}`);
    expect(join.status).toBe(200);
    expect(join.body.data.initiative.participants).toHaveLength(1);

    const duplicateJoin = await request(app)
      .post(`/api/initiatives/${id}/join`)
      .set('Authorization', `Bearer ${joinerToken}`);
    expect(duplicateJoin.status).toBe(409);

    const leave = await request(app).delete(`/api/initiatives/${id}/join`).set('Authorization', `Bearer ${joinerToken}`);
    expect(leave.status).toBe(200);
    expect(leave.body.data.initiative.participants).toHaveLength(0);
  });

  it('enforces maxParticipants capacity', async () => {
    const creatorToken = await registerAndLogin('creator2@stateu.edu');
    const a = await registerAndLogin('a@stateu.edu');
    const b = await registerAndLogin('b@stateu.edu');

    const create = await request(app)
      .post('/api/initiatives')
      .set('Authorization', `Bearer ${creatorToken}`)
      .send({
        title: 'Small Tree Planting Event',
        description: 'A small, capacity-limited tree planting session.',
        location: 'North Campus Border',
        eventDate: futureDate(),
        maxParticipants: 1,
      });
    const id = create.body.data.initiative._id;

    const join1 = await request(app).post(`/api/initiatives/${id}/join`).set('Authorization', `Bearer ${a}`);
    expect(join1.status).toBe(200);

    const join2 = await request(app).post(`/api/initiatives/${id}/join`).set('Authorization', `Bearer ${b}`);
    expect(join2.status).toBe(409);
  });
});
