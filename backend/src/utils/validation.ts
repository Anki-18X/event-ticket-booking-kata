import { ValidationError } from '../types';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function requireNonEmptyString(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${fieldName} is required`);
  }
  return value.trim();
}

export function requireValidEmail(value: unknown): string {
  const email = typeof value === 'string' ? value.trim().toLowerCase() : '';
  if (!email || !EMAIL_REGEX.test(email)) {
    throw new ValidationError('A valid email address is required');
  }
  return email;
}

export function requirePositiveInt(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

export function requireNonNegativeInt(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError(`${fieldName} must be a whole number of 0 or greater`);
  }
  return value;
}

export function requireNonNegativeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ValidationError(`${fieldName} must be a valid non-negative number`);
  }
  return value;
}

export function requireValidIsoDate(value: unknown, fieldName: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw new ValidationError(`${fieldName} is required`);
  }
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldName} must be a valid date and time`);
  }
  return parsed.toISOString();
}

export function parseIdParam(
  rawId: string | string[] | undefined,
  entityName = 'resource'
): number {
  const id = Number(rawId);
  if (!Number.isInteger(id) || id < 1) {
    throw new ValidationError(`Invalid ${entityName} ID`);
  }
  return id;
}

export function roundCurrency(amount: number): number {
  return Math.round(amount * 100) / 100;
}
