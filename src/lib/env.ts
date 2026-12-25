export interface AppEnv {
  appName: string;
  supabaseUrl: string;
  supabaseAnonKey: string;
  isSupabaseConfigured: boolean;
}

const LOCAL_DEV_HOSTS = new Set(['localhost', '127.0.0.1']);

export function isValidSupabaseUrl(rawUrl: string): boolean {
  if (!rawUrl || rawUrl.includes('your-project-ref')) {
    return false;
  }
  try {
    const parsed = new URL(rawUrl);
    if (!parsed.hostname) {
      return false;
    }
    if (parsed.protocol === 'https:') {
      return parsed.hostname.includes('.');
    }
    if (parsed.protocol === 'http:' && LOCAL_DEV_HOSTS.has(parsed.hostname)) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

const supabaseUrl = (import.meta.env.VITE_SUPABASE_URL ?? '').trim();
const supabaseAnonKey = (import.meta.env.VITE_SUPABASE_ANON_KEY ?? '').trim();

const hasValidAnonKey = Boolean(
  supabaseAnonKey &&
    !supabaseAnonKey.includes('your-public-anon-key') &&
    supabaseAnonKey.length >= 20
);

export const appEnv: AppEnv = {
  appName: (import.meta.env.VITE_APP_NAME ?? 'GlimfyChat').trim() || 'GlimfyChat',
  supabaseUrl,
  supabaseAnonKey,
  isSupabaseConfigured: Boolean(isValidSupabaseUrl(supabaseUrl) && hasValidAnonKey),
};
