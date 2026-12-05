/**
 * Input validation, URL sanitization, and environment checks.
 */

import { VALIDATION } from '../config/appConfig';

/**
 * Validate company name input.
 * Returns an error message string if invalid, or null if valid.
 */
export function validateCompanyName(input: string): string | null {
  const trimmed = input.trim();

  if (!trimmed) {
    return 'Please enter a company name.';
  }

  if (trimmed.length < VALIDATION.companyNameMin) {
    return `Company name must be at least ${VALIDATION.companyNameMin} characters.`;
  }

  if (trimmed.length > VALIDATION.companyNameMax) {
    return `Company name must be ${VALIDATION.companyNameMax} characters or fewer.`;
  }

  return null;
}

/**
 * Sanitize external URLs returned by LLMs or third-party APIs.
 * Only permits http: and https: protocols to prevent javascript: / data: XSS.
 */
export function sanitizeUrl(rawUrl: string | null | undefined): string | null {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return null;
  }
  try {
    const parsed = new URL(rawUrl.trim());
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Startup environment check.
 * Anthropic API keys are kept strictly server-side in /api/anthropic (ANTHROPIC_API_KEY)
 * and must never be bundled into the browser via VITE_ env vars.
 */
export function validateEnv(): { valid: boolean; message: string | null } {
  return { valid: true, message: null };
}
