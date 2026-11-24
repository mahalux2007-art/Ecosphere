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

async function registerAndLogin(email = 'ai-user@stateu.edu') {
  const res = await request(app)
    .post('/api/auth/register')
    .send({ name: 'AI Tester', email, password: 'Password1' });
  return res.body.data.token;
}

describe('AI routes gracefully handle no API key configured', () => {
  it('requires authentication', async () => {
    const res = await request(app)
      .post('/api/ai/classify-report')
      .send({ title: 'Leaking faucet', description: 'It has been dripping for a week straight now.' });
    expect(res.status).toBe(401);
  });

  it('classify-report falls back to clearly-labeled demo mode, never claiming AI was used', async () => {
    const token = await registerAndLogin();
    const res = await request(app)
      .post('/api/ai/classify-report')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'Leaking faucet in the hallway', description: 'Water has been dripping from the pipe for days.' });

    expect(res.status).toBe(200);
    expect(res.body.data.mode).toBe('demo');
    expect(res.body.data.aiUsed).toBe(false);
    expect(res.body.data.suggestedCategory).toBe('Water');
  });

  it('sustainability-advice falls back to clearly-labeled demo mode', async () => {
    const token = await registerAndLogin('ai-user2@stateu.edu');
    const res = await request(app)
      .post('/api/ai/sustainability-advice')
      .set('Authorization', `Bearer ${token}`)
      .send({ description: 'Overflowing waste bins near the library entrance.', category: 'Waste' });

    expect(res.status).toBe(200);
    expect(res.body.data.mode).toBe('demo');
    expect(res.body.data.aiUsed).toBe(false);
  });

  it('validates input on classify-report', async () => {
    const token = await registerAndLogin('ai-user3@stateu.edu');
    const res = await request(app)
      .post('/api/ai/classify-report')
      .set('Authorization', `Bearer ${token}`)
      .send({ title: 'x', description: 'short' });
    expect(res.status).toBe(400);
  });
});
