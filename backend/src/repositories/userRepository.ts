import { Queryable } from '../db/database';
import { Role, User, UserWithPassword } from '../types';

interface UserRow {
  id: string;
  name: string;
  email: string;
  password_hash: string;
  role: Role;
  created_at: Date;
}

const toUser = (r: UserRow): UserWithPassword => ({
  id: r.id,
  name: r.name,
  email: r.email,
  role: r.role,
  createdAt: r.created_at,
  passwordHash: r.password_hash,
});

/** Strips the password hash before a user leaves the service layer. */
export const toPublicUser = ({ passwordHash: _omit, ...user }: UserWithPassword): User => user;

export class UserRepository {
  constructor(private readonly db: Queryable) {}

  async create(data: { name: string; email: string; passwordHash: string; role: Role }): Promise<UserWithPassword> {
    const { rows } = await this.db.query<UserRow>(
      `INSERT INTO users (name, email, password_hash, role) VALUES ($1, $2, $3, $4) RETURNING *`,
      [data.name, data.email, data.passwordHash, data.role],
    );
    return toUser(rows[0]);
  }

  async findByEmail(email: string): Promise<UserWithPassword | null> {
    const { rows } = await this.db.query<UserRow>(`SELECT * FROM users WHERE email = $1`, [email]);
    return rows[0] ? toUser(rows[0]) : null;
  }

  async findById(id: string): Promise<UserWithPassword | null> {
    const { rows } = await this.db.query<UserRow>(`SELECT * FROM users WHERE id = $1`, [id]);
    return rows[0] ? toUser(rows[0]) : null;
  }
}
