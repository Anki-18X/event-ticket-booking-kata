import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import type { UserRepository } from '../repositories/userRepository';
import {
  ConflictError,
  type JwtPayload,
  type PublicUser,
  UnauthorizedError,
  type User,
  ValidationError
} from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export interface AuthResponse {
  token: string;
  user: PublicUser;
}

export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtSecret: string = env.jwtSecret
  ) {}

  async register(input: {
    name?: unknown;
    email?: unknown;
    password?: unknown;
  }): Promise<AuthResponse> {
    const name = typeof input.name === 'string' ? input.name.trim() : '';
    const email =
      typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!name) {
      throw new ValidationError('Name is required');
    }
    if (!email || !EMAIL_REGEX.test(email)) {
      throw new ValidationError('A valid email address is required');
    }
    if (password.length < 6) {
      throw new ValidationError('Password must be at least 6 characters long');
    }

    const existing = this.userRepository.findByEmail(email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = this.userRepository.create({
      name,
      email,
      passwordHash,
      role: 'user'
    });

    return this.buildAuthResponse(user);
  }

  async login(input: {
    email?: unknown;
    password?: unknown;
  }): Promise<AuthResponse> {
    const email =
      typeof input.email === 'string' ? input.email.trim().toLowerCase() : '';
    const password = typeof input.password === 'string' ? input.password : '';

    if (!email || !password) {
      throw new ValidationError('Email and password are required');
    }

    const user = this.userRepository.findByEmail(email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password');
    }

    return this.buildAuthResponse(user);
  }

  private buildAuthResponse(user: User): AuthResponse {
    const payload: JwtPayload = {
      userId: user.id,
      email: user.email,
      name: user.name,
      role: user.role
    };

    const token = jwt.sign(payload, this.jwtSecret, { expiresIn: '24h' });

    const { passwordHash: _ignored, ...publicUser } = user;
    return { token, user: publicUser };
  }
}
