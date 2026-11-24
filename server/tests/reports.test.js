import request from 'supertest';
import { startTestDB, stopTestDB, clearCollections, getApp } from './helpers/testServer.js';
import User from '../src/models/User.js';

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

async function registerAndLogin(email = 'student@stateu.edu') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'Student One', email, password: 'Password1', department: 'CS' });
  return { token: res.body.data.token, user: res.body.data.user };
}

async function createModerator(email = 'mod@stateu.edu') {
  const moderator = await User.create({
    name: 'Mod One',
    email,
    password: 'Password1',
    role: 'moderator',
  });
  const login = await request(app).post('/api/auth/login').send({ email, password: 'Password1' });
  return { token: login.body.data.token, user: moderator };
}

const validReport = {
  title: 'Leaking faucet in East Hall',
  description: 'The faucet has been dripping continuously for several days now.',
  category: 'Water',
  location: 'East Hall, 1st floor',
};

describe('Report CRUD and authorization', () => {
  it('rejects report creation without auth', async () => {
    const res = await request(app).post('/api/reports').send(validReport);
    expect(res.status).toBe(401);
  });

  it('validates required fields', async () => {
    const { token } = await registerAndLogin();
    const res = await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'x', description: 'short', category: 'NotACategory', location: '' });
    expect(res.status).toBe(400);
    expect(res.body.errors.length).toBeGreaterThan(0);
  });

  it('creates a report, defaults to Submitted, and awards points once', async () => {
    const { token, user } = await registerAndLogin();
    const res = await request(app).post('/api/reports').set('Authorization', `Bearer ${token}`).send(validReport);
    expect(res.status).toBe(201);
    expect(res.body.data.report.status).toBe('Submitted');
    expect(res.body.data.report.createdBy.name).toBe('Student One');

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);
    expect(me.body.data.user.ecoPoints).toBe(5);
    void user;
  });

  it('lets the creator edit while Submitted, and blocks others', async () => {
    const { token } = await registerAndLogin('owner@stateu.edu');
    const { token: otherToken } = await registerAndLogin('other@stateu.edu');

    const create = await request(app).post('/api/reports').set('Authorization', `Bearer ${token}`).send(validReport);
    const id = create.body.data.report._id;

    const forbidden = await request(app)
      .patch(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${otherToken}`)
      .send({ title: 'Hijacked title that is long enough' });
    expect(forbidden.status).toBe(403);

    const ok = await request(app)
      .patch(`/api/reports/${id}`)
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Updated title that is long enough' });
    expect(ok.status).toBe(200);
    expect(ok.body.data.report.title).toBe('Updated title that is long enough');
  });

  it('only a moderator can change report status, following valid transitions', async () => {
    const { token } = await registerAndLogin();
    const { token: modToken } = await createModerator();

    const create = await request(app).post('/api/reports').set('Authorization', `Bearer ${token}`).send(validReport);
    const id = create.body.data.report._id;

    const asStudent = await request(app)
      .patch(`/api/reports/${id}/status`)
      .set('Authorization', `Bearer ${token}`)
      .send({ status: 'Resolved' });
    expect(asStudent.status).toBe(403);

    const invalidJump = await request(app)
      .patch(`/api/reports/${id}/status`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'NotAStatus' });
    expect(invalidJump.status).toBe(400);

    const resolve = await request(app)
      .patch(`/api/reports/${id}/status`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'Resolved' });
    expect(resolve.status).toBe(200);
    expect(resolve.body.data.report.status).toBe('Resolved');
    expect(resolve.body.data.report.resolvedAt).toBeTruthy();

    // Resolved is terminal in this state machine.
    const reopen = await request(app)
      .patch(`/api/reports/${id}/status`)
      .set('Authorization', `Bearer ${modToken}`)
      .send({ status: 'Submitted' });
    expect(reopen.status).toBe(409);
  });

  it('toggles upvotes without duplication', async () => {
    const { token } = await registerAndLogin('author@stateu.edu');
    const { token: voterToken } = await registerAndLogin('voter@stateu.edu');

    const create = await request(app).post('/api/reports').set('Authorization', `Bearer ${token}`).send(validReport);
    const id = create.body.data.report._id;

    const first = await request(app).post(`/api/reports/${id}/upvote`).set('Authorization', `Bearer ${voterToken}`);
    expect(first.body.data.upvoted).toBe(true);
    expect(first.body.data.upvoteCount).toBe(1);

    const second = await request(app).post(`/api/reports/${id}/upvote`).set('Authorization', `Bearer ${voterToken}`);
    expect(second.body.data.upvoted).toBe(false);
    expect(second.body.data.upvoteCount).toBe(0);
  });

  it('paginates and filters the report list', async () => {
    const { token } = await registerAndLogin();
    await request(app).post('/api/reports').set('Authorization', `Bearer ${token}`).send(validReport);
    await request(app)
      .post('/api/reports')
      .set('Authorization', `Bearer ${token}`)
      .send({ ...validReport, title: 'Overflowing bin near the quad', category: 'Waste' });

    const res = await request(app).get('/api/reports').query({ category: 'Waste', page: 1, limit: 5 });
    expect(res.status).toBe(200);
    expect(res.body.data.reports).toHaveLength(1);
    expect(res.body.meta.total).toBe(1);
  });
});
