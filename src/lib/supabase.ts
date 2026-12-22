import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { cleanEnvValue, normalizeSupabaseProjectUrl } from '../shared/supabaseConfig.ts';
import { extractReadableError } from '../shared/errorUtils.ts';

let supabaseInstance: SupabaseClient | null = null;
let configuredUrl = '';
let configuredAnonKey = '';
let configError: string | null = null;
let initPromise: Promise<SupabaseClient | null> | null = null;

function createNormalizedClient(rawUrl: string, rawAnonKey: string): SupabaseClient | null {
  const urlResult = normalizeSupabaseProjectUrl(rawUrl);
  const anonKey = cleanEnvValue(rawAnonKey);

  if (urlResult.error) {
    configError = urlResult.error;
    return null;
  }

  if (!urlResult.origin || !anonKey) {
    return null;
  }

  if (/^(MY_SUPABASE_ANON_KEY|YOUR_SUPABASE_ANON_KEY|<.*>)$/i.test(anonKey)) {
    configError = 'Supabase anon key is still set to a placeholder value.';
    return null;
  }

  configuredUrl = urlResult.origin;
  configuredAnonKey = anonKey;
  configError = null;

  return createClient(configuredUrl, configuredAnonKey, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
    },
  });
}

// Attempt eager initialization from Vite build-time public env vars
const metaEnv = (import.meta as { env?: Record<string, string | undefined> }).env;
const viteUrl = metaEnv?.VITE_SUPABASE_URL;
const viteAnon = metaEnv?.VITE_SUPABASE_ANON_KEY;
if (viteUrl && viteAnon) {
  supabaseInstance = createNormalizedClient(viteUrl, viteAnon);
}

export async function initSupabaseClient(): Promise<SupabaseClient | null> {
  if (supabaseInstance) return supabaseInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const res = await fetch('/api/config/public');
      if (res.ok) {
        const data = (await res.json()) as {
          supabaseUrl?: string;
          supabaseAnonKey?: string;
          configured?: boolean;
          configError?: string | null;
        };
        if (data.configError) {
          configError = data.configError;
        }
        if (data.configured && data.supabaseUrl && data.supabaseAnonKey) {
          supabaseInstance = createNormalizedClient(data.supabaseUrl, data.supabaseAnonKey);
        }
      }
    } catch {
      // Runtime config endpoint unavailable or offline
    }
    return supabaseInstance;
  })();

  return initPromise;
}

export function getSupabaseClient(): SupabaseClient | null {
  return supabaseInstance;
}

export function getSupabaseConfigError(): string | null {
  return configError;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(supabaseInstance);
}

export function validateEmailFormat(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) return 'Email address is required.';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  if (!emailRegex.test(trimmed)) {
    return 'Please enter a valid email address (for example, name@example.com).';
  }
  return null;
}

export function validatePasswordStrength(password: string): string | null {
  if (!password) return 'Password is required.';
  if (password.length < 8) {
    return 'Password is too weak. Use at least 8 characters.';
  }
  if (!/[A-Za-z]/.test(password) || !/[0-9]/.test(password)) {
    return 'Password must include at least one letter and one number.';
  }
  return null;
}

export function mapSupabaseAuthError(err: unknown): string {
  const raw = extractReadableError(err, '');
  const lower = raw.toLowerCase();

  if (lower.includes('invalid path specified in request url')) {
    return 'Authentication endpoint error: verify that VITE_SUPABASE_URL is set to your root Supabase Project URL (for example, https://<project-ref>.supabase.co) without /auth/v1 or /rest/v1.';
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed')
  ) {
    return 'Network error: Unable to reach the authentication service. Check your internet connection and try again.';
  }
  if (lower.includes('invalid login credentials')) {
    return 'Incorrect email or password. Please check your credentials and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Your email address is not verified yet. Please click the verification link in your inbox.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Please sign in or reset your password.';
  }
  if (lower.includes('password should be at least') || lower.includes('weak password')) {
    return 'Password is too weak. Please choose at least 8 characters with letters and numbers.';
  }
  if (
    lower.includes('otp_expired') ||
    lower.includes('link is invalid or has expired') ||
    lower.includes('token has expired')
  ) {
    return 'This verification or password reset link is invalid or has expired. Please request a fresh link.';
  }
  if (
    lower.includes('jwt expired') ||
    lower.includes('refresh_token_not_found') ||
    lower.includes('session_not_found')
  ) {
    return 'Your session has expired. Please sign in again to continue.';
  }
  if (lower.includes('provider is not enabled') || lower.includes('unsupported provider')) {
    return 'Google sign-in is not enabled yet in Supabase Authentication → Providers → Google.';
  }
  if (lower.includes('access_denied')) {
    return 'Sign-in was cancelled or denied before completion.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts. Please wait a moment before trying again.';
  }
  if (lower.includes('unable to validate email address')) {
    return 'Please enter a valid email address.';
  }
  return raw || 'Authentication failed. Please try again.';
}

export function mapSupabaseDbError(err: unknown): string {
  return extractReadableError(err, 'Database operation failed. Please try again.');
}
