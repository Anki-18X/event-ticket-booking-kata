import type { NextFunction, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../config/env';
import {
  type AuthenticatedRequest,
  ForbiddenError,
  type JwtPayload,
  UnauthorizedError
} from '../types';

export function createAuthMiddleware(jwtSecret: string = env.jwtSecret) {
  return function authenticate(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
  ): void {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(new UnauthorizedError('Missing or invalid authorization token'));
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(new UnauthorizedError('Missing or invalid authorization token'));
      return;
    }

    try {
      const decoded = jwt.verify(token, jwtSecret) as JwtPayload;
      req.user = decoded;
      next();
    } catch {
      next(new UnauthorizedError('Invalid or expired token'));
    }
  };
}

export function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    next(new UnauthorizedError('Authentication required'));
    return;
  }
  if (req.user.role !== 'admin') {
    next(new ForbiddenError('Admin privileges are required'));
    return;
  }
  next();
}
