/**
 * Authentication Utility Functions
 * Security helpers for login validation and rate limiting
 */

// Rate limiting storage (in-memory for client-side, should be Redis in production)
const loginAttempts = new Map<string, { count: number; lockoutUntil: Date | null }>();

// Constants
export const MAX_LOGIN_ATTEMPTS = 5;
export const LOCKOUT_DURATION_MS = 15 * 60 * 1000; // 15 minutes
export const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
export const MAX_ATTEMPTS_PER_WINDOW = 3;

/**
 * Get client IP address (for server-side)
 */
export function getClientIP(): string {
  if (typeof window === 'undefined') {
    return 'unknown';
  }
  // Client-side: we'll use a combination of user agent and session
  return typeof navigator !== 'undefined' ? navigator.userAgent.substring(0, 50) : 'unknown';
}

/**
 * Check if email is locked out
 */
export function isEmailLocked(email: string): { locked: boolean; lockoutUntil: Date | null } {
  const key = email.toLowerCase();
  const attempt = loginAttempts.get(key);
  
  if (!attempt) {
    return { locked: false, lockoutUntil: null };
  }
  
  if (attempt.lockoutUntil && attempt.lockoutUntil > new Date()) {
    return { locked: true, lockoutUntil: attempt.lockoutUntil };
  }
  
  // Lockout expired, reset
  if (attempt.lockoutUntil && attempt.lockoutUntil <= new Date()) {
    loginAttempts.delete(key);
    return { locked: false, lockoutUntil: null };
  }
  
  return { locked: false, lockoutUntil: null };
}

/**
 * Record a failed login attempt
 */
export function recordFailedAttempt(email: string): { locked: boolean; attemptsRemaining: number; lockoutUntil: Date | null } {
  const key = email.toLowerCase();
  const attempt = loginAttempts.get(key) || { count: 0, lockoutUntil: null };
  
  attempt.count += 1;
  
  if (attempt.count >= MAX_LOGIN_ATTEMPTS) {
    attempt.lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION_MS);
    loginAttempts.set(key, attempt);
    return { 
      locked: true, 
      attemptsRemaining: 0, 
      lockoutUntil: attempt.lockoutUntil 
    };
  }
  
  loginAttempts.set(key, attempt);
  return { 
    locked: false, 
    attemptsRemaining: MAX_LOGIN_ATTEMPTS - attempt.count, 
    lockoutUntil: null 
  };
}

/**
 * Clear failed attempts on successful login
 */
export function clearFailedAttempts(email: string): void {
  const key = email.toLowerCase();
  loginAttempts.delete(key);
}

/**
 * Validate email format
 */
export function validateEmail(email: string): { valid: boolean; error?: string } {
  if (!email) {
    return { valid: false, error: 'Email is required' };
  }
  
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    return { valid: false, error: 'Please enter a valid email address' };
  }
  
  // Additional checks
  if (email.length > 254) {
    return { valid: false, error: 'Email is too long' };
  }
  
  return { valid: true };
}

/**
 * Check password strength
 */
export function checkPasswordStrength(password: string): {
  strength: 'weak' | 'medium' | 'strong' | 'very-strong';
  score: number;
  checks: {
    minLength: boolean;
    hasUpper: boolean;
    hasLower: boolean;
    hasNumber: boolean;
    hasSpecial: boolean;
  };
} {
  const checks = {
    minLength: password.length >= 8,
    hasUpper: /[A-Z]/.test(password),
    hasLower: /[a-z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };
  
  const score = Object.values(checks).filter(Boolean).length;
  
  let strength: 'weak' | 'medium' | 'strong' | 'very-strong' = 'weak';
  if (score >= 5) {
    strength = 'very-strong';
  } else if (score >= 4) {
    strength = 'strong';
  } else if (score >= 3) {
    strength = 'medium';
  }
  
  return { strength, score, checks };
}

/**
 * Generate CSRF token
 */
export function generateCSRFToken(): string {
  const array = new Uint8Array(32);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(array);
  } else {
    // Fallback for environments without crypto
    for (let i = 0; i < array.length; i++) {
      array[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Store CSRF token in session storage
 */
export function storeCSRFToken(): string {
  const token = generateCSRFToken();
  if (typeof window !== 'undefined') {
    sessionStorage.setItem('csrf_token', token);
  }
  return token;
}

/**
 * Get CSRF token from session storage
 */
export function getCSRFToken(): string | null {
  if (typeof window !== 'undefined') {
    return sessionStorage.getItem('csrf_token');
  }
  return null;
}

/**
 * Verify CSRF token
 */
export function verifyCSRFToken(token: string): boolean {
  const storedToken = getCSRFToken();
  return storedToken !== null && storedToken === token;
}
