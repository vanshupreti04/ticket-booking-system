import jwt from 'jsonwebtoken';
import { signToken, verifyToken } from '../../src/services/authService';

describe('JWT helpers', () => {
  it('round-trips id and role', () => {
    expect(verifyToken(signToken({ id: 'u1', role: 'admin' }))).toEqual({ id: 'u1', role: 'admin' });
  });
  it('rejects a token signed with another secret', () => {
    const forged = jwt.sign({ role: 'admin' }, 'other-secret', { subject: 'u1' });
    expect(() => verifyToken(forged)).toThrow();
  });
  it('rejects a token with an unknown role', () => {
    const odd = jwt.sign({ role: 'root' }, 'test-secret', { subject: 'u1' });
    expect(() => verifyToken(odd)).toThrow('Invalid token');
  });
});
