import request from 'supertest';
import { app, auth, closeDb, createUser, resetDb } from '../helpers/testUtils';

beforeEach(resetDb);
afterAll(closeDb);

describe('POST /api/auth/register', () => {
  it('creates a user with role "user" and returns a token without the password hash', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Asha', email: 'Asha@Example.com', password: 'Password123' });

    expect(res.status).toBe(201);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({ name: 'Asha', email: 'asha@example.com', role: 'user' });
    expect(res.body.user.passwordHash).toBeUndefined();
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('ignores an attempt to self-assign the admin role', async () => {
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Eve', email: 'eve@example.com', password: 'Password123', role: 'admin' });
    expect(res.status).toBe(201);
    expect(res.body.user.role).toBe('user');
  });

  it('rejects a duplicate email with 409', async () => {
    await createUser({ email: 'dup@example.com' });
    const res = await request(app)
      .post('/api/auth/register')
      .send({ name: 'Other', email: 'DUP@example.com', password: 'Password123' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('EMAIL_TAKEN');
  });

  it.each([
    [{ email: 'a@b.com', password: 'Password123' }, 'Name is required'],
    [{ name: 'A', email: 'bad', password: 'Password123' }, 'Email must be valid'],
    [{ name: 'A', email: 'a@b.com', password: 'short' }, 'Password must be at least 8 characters'],
  ])('rejects invalid payload %#', async (body, message) => {
    const res = await request(app).post('/api/auth/register').send(body);
    expect(res.status).toBe(400);
    expect(res.body.error.message).toBe(message);
  });
});

describe('POST /api/auth/login', () => {
  it('logs in with correct credentials', async () => {
    await createUser({ email: 'login@example.com', password: 'Password123' });
    const res = await request(app).post('/api/auth/login').send({ email: 'LOGIN@example.com', password: 'Password123' });
    expect(res.status).toBe(200);
    expect(res.body.token).toEqual(expect.any(String));
    expect(res.body.user.email).toBe('login@example.com');
  });

  it('gives the same 401 for a wrong password and an unknown email', async () => {
    await createUser({ email: 'known@example.com' });
    const wrong = await request(app).post('/api/auth/login').send({ email: 'known@example.com', password: 'nope-nope' });
    const unknown = await request(app).post('/api/auth/login').send({ email: 'ghost@example.com', password: 'Password123' });
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body.error.message).toBe(unknown.body.error.message);
  });

  it('rejects a missing password with 400', async () => {
    const res = await request(app).post('/api/auth/login').send({ email: 'a@b.com' });
    expect(res.status).toBe(400);
  });
});

describe('token protection', () => {
  it('rejects requests without a token', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
  });

  it('rejects a garbage token', async () => {
    const res = await request(app).get('/api/events').set('Authorization', 'Bearer not.a.jwt');
    expect(res.status).toBe(401);
  });

  it('GET /api/auth/me returns the current user', async () => {
    const user = await createUser({ email: 'me@example.com' });
    const res = await request(app).get('/api/auth/me').set(auth(user));
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe('me@example.com');
  });
});

describe('misc', () => {
  it('health check is public', async () => {
    expect((await request(app).get('/api/health')).body).toEqual({ status: 'ok' });
  });
  it('unknown routes return a JSON 404', async () => {
    const res = await request(app).get('/api/nope');
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('NOT_FOUND');
  });
  it('malformed JSON returns 400', async () => {
    const res = await request(app).post('/api/auth/login').set('Content-Type', 'application/json').send('{bad');
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe('INVALID_JSON');
  });
});
