import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabasePublishableKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const isSupabaseConfigured = Boolean(supabaseUrl && supabasePublishableKey);

// Use only the browser-safe publishable/anon key in this frontend.
// Never expose a Supabase service_role or secret key in Vite environment variables.
export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabasePublishableKey, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true,
      },
    })
  : null;

export function normalizeOptionalPhone(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const phone = raw.replace(/[\s().-]/g, '');
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
    throw new Error('For now, enter an optional mobile number in international format, including the country code, e.g. +231770000000. This number will not be verified until SMS is configured.');
  }
  return phone;
}

export function getWavesDisplayName(user) {
  const metadata = user?.user_metadata || {};
  const fromMetadata = metadata.full_name || [metadata.first_name, metadata.last_name].filter(Boolean).join(' ');
  return fromMetadata || user?.email || user?.phone || 'Waves member';
}
