type ClientErrorType = 'react-boundary' | 'window-error' | 'unhandled-rejection';

const reportedFingerprints = new Map<string, number>();
let listenersInstalled = false;

function sanitizeClientMessage(raw: unknown): string {
  const str = typeof raw === 'string' ? raw : raw instanceof Error ? raw.message : String(raw || 'Unknown error');
  return str
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, '[redacted-token]')
    .replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]')
    .replace(/https?:\/\/[^\s?]+\?[^\s]+/gi, (match) => match.split('?')[0])
    .trim()
    .slice(0, 200);
}

function getCurrentSafeView(): string {
  try {
    const params = new URLSearchParams(window.location.search);
    const view = params.get('view') || 'app';
    return view.replace(/[^a-z0-9_-]/gi, '').slice(0, 48) || 'app';
  } catch {
    return 'app';
  }
}

export function reportClientError(payload: {
  errorType: ClientErrorType;
  message: unknown;
  view?: string;
}): void {
  if (typeof window === 'undefined') return;
  const message = sanitizeClientMessage(payload.message);
  if (!message) return;

  // Ignore benign browser resize/dev-socket noise
  const lower = message.toLowerCase();
  if (
    lower.includes('resizeobserver loop') ||
    lower.includes('websocket') ||
    lower.includes('script error.')
  ) {
    return;
  }

  const view = (payload.view || getCurrentSafeView()).replace(/[^a-z0-9_-]/gi, '').slice(0, 48) || 'app';
  const fingerprint = `${payload.errorType}:${view}:${message.slice(0, 80)}`;
  const now = Date.now();
  const prev = reportedFingerprints.get(fingerprint);
  if (prev && now - prev < 15_000) return;
  reportedFingerprints.set(fingerprint, now);

  const body = JSON.stringify({
    errorType: payload.errorType,
    message,
    view,
  });

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([body], { type: 'application/json' });
      if (navigator.sendBeacon('/api/monitoring/client-error', blob)) {
        return;
      }
    }
    void fetch('/api/monitoring/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {
      // swallow network failures during monitoring
    });
  } catch {
    // never let monitoring throw inside error handlers
  }
}

export function installGlobalErrorListeners(): void {
  if (typeof window === 'undefined' || listenersInstalled) return;
  listenersInstalled = true;

  window.addEventListener('error', (event) => {
    reportClientError({
      errorType: 'window-error',
      message: event.error?.message || event.message || 'Unhandled runtime error',
    });
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message =
      reason instanceof Error
        ? reason.message
        : typeof reason === 'string'
        ? reason
        : 'Unhandled promise rejection';
    reportClientError({
      errorType: 'unhandled-rejection',
      message,
    });
  });
}
