import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { config } from '../config';
import { Database } from '../db/database';
import { ConflictError, UnauthorizedError } from '../errors/AppError';
import { toPublicUser, UserRepository } from '../repositories/userRepository';
import { AuthUser, User } from '../types';
import { isUniqueViolation } from '../utils/pgErrors';
import { LoginInput, RegisterInput } from '../validation/schemas';

export interface AuthResult {
  token: string;
  user: User;
}

export class AuthService {
  private readonly users: UserRepository;

  constructor(db: Database) {
    this.users = new UserRepository(db);
  }

  /** Public registration always creates a normal user; admins come from the seed script. */
  async register(input: RegisterInput): Promise<AuthResult> {
    if (await this.users.findByEmail(input.email)) {
      throw new ConflictError('An account with this email already exists', 'EMAIL_TAKEN');
    }
    const passwordHash = await bcrypt.hash(input.password, config.bcryptRounds);
    try {
      const user = await this.users.create({ name: input.name, email: input.email, passwordHash, role: 'user' });
      return { token: signToken({ id: user.id, role: user.role }), user: toPublicUser(user) };
    } catch (error) {
      // Two simultaneous sign-ups with the same email: the DB constraint is the final arbiter.
      if (isUniqueViolation(error)) throw new ConflictError('An account with this email already exists', 'EMAIL_TAKEN');
      throw error;
    }
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = await this.users.findByEmail(input.email);
    // Same message for unknown email and wrong password so accounts cannot be enumerated.
    const valid = user ? await bcrypt.compare(input.password, user.passwordHash) : false;
    if (!user || !valid) throw new UnauthorizedError('Invalid email or password');
    return { token: signToken({ id: user.id, role: user.role }), user: toPublicUser(user) };
  }

  async getProfile(userId: string): Promise<User> {
    const user = await this.users.findById(userId);
    if (!user) throw new UnauthorizedError('Account no longer exists');
    return toPublicUser(user);
  }
}

export function signToken(user: AuthUser): string {
  return jwt.sign({ role: user.role }, config.jwtSecret, {
    subject: user.id,
    expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
  });
}

export function verifyToken(token: string): AuthUser {
  const payload = jwt.verify(token, config.jwtSecret) as jwt.JwtPayload;
  if (!payload.sub || (payload.role !== 'user' && payload.role !== 'admin')) {
    throw new UnauthorizedError('Invalid token');
  }
  return { id: payload.sub, role: payload.role };
}
