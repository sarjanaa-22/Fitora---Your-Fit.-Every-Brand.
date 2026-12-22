/**
 * Reusable FITORA Error Formatting Utilities
 * Ensures Supabase/PostgREST objects, HTTP responses, Fetch errors, and unknown
 * values always render clear human-readable messages — never "[object Object]".
 */

interface SupabaseLikeError {
  message?: unknown;
  details?: unknown;
  hint?: unknown;
  code?: unknown;
  error?: unknown;
  error_description?: unknown;
  status?: unknown;
  statusText?: unknown;
}

const POSTGRES_CODE_MESSAGES: Record<string, string> = {
  '23505': 'A measurement profile already exists for your account. Your existing profile will be updated instead.',
  '23514': 'One or more measurements are outside realistic limits. Please verify your entries and try again.',
  '23502': 'A required field was missing while saving. Please review your entries and try again.',
  '42501': 'Permission denied by database security policy. Please confirm you are signed in to your own account.',
  '42703': 'A newer measurement field is not yet enabled on the database server. Core measurements were preserved.',
  '42P01': 'A required FITORA database table has not been initialized in Supabase yet. Apply migration 013_fitora_complete_database_repair.sql in your Supabase SQL Editor and reload the schema cache.',
  PGRST116: 'Requested profile record was not found.',
  PGRST204: 'Database schema cache is updating for new measurement columns.',
  PGRST205: 'A required FITORA database table could not be found in the Supabase schema cache. Please run supabase/migrations/013_fitora_complete_database_repair.sql in your Supabase SQL Editor.',
  PGRST301: 'Your login session expired. Please sign in again to save your measurements.',
};

function readNonEmptyString(val: unknown): string {
  if (typeof val !== 'string') return '';
  const trimmed = val.trim();
  if (!trimmed || trimmed === '[object Object]' || trimmed === 'undefined' || trimmed === 'null') {
    return '';
  }
  return trimmed;
}

function mapKnownPatterns(rawText: string, code: string): string {
  const lower = rawText.toLowerCase();

  if (code && POSTGRES_CODE_MESSAGES[code]) {
    if (code === '23514' || lower.includes('check constraint')) {
      return POSTGRES_CODE_MESSAGES['23514'];
    }
    if (code === '42501') return POSTGRES_CODE_MESSAGES['42501'];
    if (code === '23505') return POSTGRES_CODE_MESSAGES['23505'];
    if (code === 'PGRST301') return POSTGRES_CODE_MESSAGES.PGRST301;
    if (code === 'PGRST205') return POSTGRES_CODE_MESSAGES.PGRST205;
    if (code === '42P01') return POSTGRES_CODE_MESSAGES['42P01'];
  }

  if (
    (lower.includes('could not find the table') && lower.includes('schema cache')) ||
    (lower.includes('relation') && lower.includes('does not exist'))
  ) {
    return POSTGRES_CODE_MESSAGES.PGRST205;
  }
  if (lower.includes('invalid path specified in request url')) {
    return 'Database request path configuration error. Verify your Supabase Project URL has no trailing /rest/v1 or /auth/v1.';
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('err_internet_disconnected') ||
    lower.includes('load failed')
  ) {
    return 'Network connection error while saving your changes. Please check your internet connection and try again.';
  }
  if (lower.includes('timeout') || lower.includes('timed out') || lower.includes('aborted')) {
    return 'The request took too long to respond. Please try again.';
  }
  if (
    lower.includes('jwt expired') ||
    lower.includes('not authenticated') ||
    lower.includes('refresh_token_not_found') ||
    lower.includes('session_not_found')
  ) {
    return 'Your session has expired. Please sign in again to continue.';
  }
  if (lower.includes('row-level security') || lower.includes('permission denied')) {
    return 'Permission denied by database security policy. Please confirm you are signed in to your own account.';
  }
  if (lower.includes('check constraint') || lower.includes('invalid input syntax') || lower.includes('out of range')) {
    return 'One or more values are outside the allowed measurement range. Please check your numbers and try again.';
  }
  if (lower.includes('duplicate key')) {
    return 'Your measurement profile already exists and will be updated cleanly.';
  }

  return rawText;
}

export function extractReadableError(
  err: unknown,
  fallback = 'Something went wrong while saving your changes. Please try again.'
): string {
  if (err === null || err === undefined) return fallback;

  if (typeof err === 'string') {
    const clean = readNonEmptyString(err);
    return clean ? mapKnownPatterns(clean, '') : fallback;
  }

  if (typeof err === 'number' || typeof err === 'boolean') {
    return fallback;
  }

  if (err instanceof Error) {
    const msg = readNonEmptyString(err.message);
    if (msg) return mapKnownPatterns(msg, '');
    return fallback;
  }

  if (Array.isArray(err)) {
    const firstValid = err.map((item) => extractReadableError(item, '')).find(Boolean);
    return firstValid || fallback;
  }

  if (typeof err === 'object') {
    const obj = err as SupabaseLikeError;
    const code = readNonEmptyString(obj.code);
    const primary =
      readNonEmptyString(obj.message) ||
      (obj.message && typeof obj.message === 'object' ? extractReadableError(obj.message, '') : '') ||
      readNonEmptyString(obj.error_description) ||
      (typeof obj.error === 'string' ? readNonEmptyString(obj.error) : '') ||
      (obj.error && typeof obj.error === 'object' ? extractReadableError(obj.error, '') : '') ||
      readNonEmptyString(obj.details) ||
      readNonEmptyString(obj.hint) ||
      readNonEmptyString(obj.statusText);

    if (primary) {
      const mapped = mapKnownPatterns(primary, code);
      // Avoid dumping opaque PostgREST schema jargon when mapped cleanly
      if (mapped && !mapped.includes('[object Object]')) {
        return mapped;
      }
    }

    if (code && POSTGRES_CODE_MESSAGES[code]) {
      return POSTGRES_CODE_MESSAGES[code];
    }

    if (typeof obj.status === 'number' && obj.status >= 400) {
      if (obj.status === 401 || obj.status === 403) {
        return 'Your session expired or lacks permission for this action. Please sign in again.';
      }
      if (obj.status === 404) {
        return 'Requested service resource could not be found.';
      }
      if (obj.status >= 500) {
        return 'Our server experienced a temporary error. Please try again in a moment.';
      }
      return `Request failed with status ${obj.status}. Please review your input and try again.`;
    }
  }

  return fallback;
}

export function ensureSafeErrorMessage(
  msg: unknown,
  fallback = 'Unable to complete your request. Please try again.'
): string {
  const extracted = extractReadableError(msg, fallback);
  return extracted.includes('[object Object]') ? fallback : extracted;
}

export function isMissingColumnOrSchemaError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const obj = err as SupabaseLikeError;
  const code = readNonEmptyString(obj.code);
  if (code === 'PGRST205' || code === '42P01') return false;
  if (code === '42703' || code === 'PGRST204') return true;
  const combined = `${readNonEmptyString(obj.message)} ${readNonEmptyString(obj.details)}`.toLowerCase();
  if (combined.includes('could not find the table')) return false;
  return (
    (combined.includes('could not find the') && combined.includes('column')) ||
    (combined.includes('column') && combined.includes('does not exist'))
  );
}
