import { isValidLiveSessionId } from './liveSnapshot';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'fxmawardi@gmail.com';

export function isLocalDevelopmentHost(hostname: string): boolean {
  const normalized = hostname.trim().toLowerCase();
  return (
    normalized === 'localhost' ||
    normalized === '127.0.0.1' ||
    normalized === '[::1]' ||
    normalized.endsWith('.localhost')
  );
}

export function isOperatorGateRequired(hostname: string, search: string): boolean {
  try {
    const params = new URLSearchParams(search);
    if (params.get('gate') === '1') return true;
  } catch {
    // Ignore malformed query string
  }
  return !isLocalDevelopmentHost(hostname);
}

export function isAdminEmail(
  email: string | null | undefined,
  emailVerified: boolean | undefined
): boolean {
  if (!email || emailVerified !== true) return false;
  return email.trim().toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL;
}

export function extractLiveSessionCode(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  if (isValidLiveSessionId(trimmed)) {
    return trimmed;
  }

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return null;
    }
    const sessionParam = parsed.searchParams.get('session');
    if (sessionParam && isValidLiveSessionId(sessionParam)) {
      return sessionParam;
    }
  } catch {
    // Not a full URL; fall through
  }

  return null;
}

export function formatAuthErrorMessage(error: unknown, hostname: string): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code ?? '')
      : '';
  const msg = error instanceof Error ? error.message : String(error);

  if (code === 'auth/popup-closed-by-user' || msg.includes('popup-closed-by-user')) {
    return '';
  }
  if (
    code === 'auth/unauthorized-domain' ||
    msg.includes('unauthorized-domain')
  ) {
    return `Domain "${hostname}" belum terdaftar di Firebase Authentication. Tambahkan domain ini pada Firebase Console → Authentication → Settings → Authorized domains.`;
  }
  if (code === 'auth/popup-blocked' || msg.includes('popup-blocked')) {
    return 'Jendela login Google diblokir oleh browser. Izinkan pop-up untuk situs ini lalu coba lagi.';
  }
  if (
    code === 'auth/network-request-failed' ||
    msg.includes('network-request-failed')
  ) {
    return 'Gagal terhubung ke layanan login Google. Periksa koneksi internet Anda.';
  }
  return 'Gagal masuk dengan akun Google. Silakan coba lagi.';
}
