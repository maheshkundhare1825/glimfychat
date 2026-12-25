import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { appEnv } from './env';

/**
 * Modular Supabase client.
 * Returns null until VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY are set in .env.local.
 * Authentication, database queries, and realtime channels will connect here in Stage 2+.
 */
export const supabase: SupabaseClient | null = appEnv.isSupabaseConfigured
  ? createClient(appEnv.supabaseUrl, appEnv.supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
