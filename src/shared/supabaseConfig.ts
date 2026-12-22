export interface NormalizedSupabaseUrlResult {
  origin: string | null;
  hadPathStripped: boolean;
  error: string | null;
}

export function cleanEnvValue(raw: string | undefined | null): string {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function normalizeSupabaseProjectUrl(
  raw: string | undefined | null
): NormalizedSupabaseUrlResult {
  const cleaned = cleanEnvValue(raw);
  if (!cleaned) {
    return { origin: null, hadPathStripped: false, error: null };
  }

  if (/^(MY_SUPABASE_URL|YOUR_SUPABASE_URL|<.*>)$/i.test(cleaned)) {
    return {
      origin: null,
      hadPathStripped: false,
      error: 'Supabase URL is still set to a placeholder value.',
    };
  }

  const hasExplicitScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//i.test(cleaned);
  const withScheme = hasExplicitScheme ? cleaned : `https://${cleaned}`;

  try {
    const parsed = new URL(withScheme);
    const isLocal =
      parsed.hostname === 'localhost' ||
      parsed.hostname === '127.0.0.1' ||
      parsed.hostname === '0.0.0.0';

    if (parsed.protocol !== 'https:' && !(isLocal && parsed.protocol === 'http:')) {
      return {
        origin: null,
        hadPathStripped: false,
        error: 'Supabase Project URL must use https:// (or http:// for localhost).',
      };
    }

    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      if (!isLocal) {
        return {
          origin: null,
          hadPathStripped: false,
          error: 'Supabase Project URL host is invalid.',
        };
      }
    }

    const hadPathStripped = Boolean(
      (parsed.pathname && parsed.pathname !== '/') || parsed.search || parsed.hash
    );

    // Return strictly the root origin (e.g. https://<ref>.supabase.co) so /auth/v1 or /rest/v1 paths are never duplicated
    return {
      origin: parsed.origin,
      hadPathStripped,
      error: null,
    };
  } catch {
    return {
      origin: null,
      hadPathStripped: false,
      error: 'Invalid Supabase Project URL format.',
    };
  }
}
