import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient, processLock } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

/* Supabase client (setup from Supabase's Expo guide). Keys come from swim-club-app/.env, which Git ignores.
   Only the publishable key belongs in the app: Row Level Security in the database protects the data. */
const url = process.env.EXPO_PUBLIC_SUPABASE_URL ?? '';
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? '';

/** False when .env is missing: the app then runs offline with sample seats, as before. */
export const supabaseConfigured = !!(url && key);

export const supabase = createClient(url || 'https://placeholder.supabase.co', key || 'missing-key', {
  auth: {
    ...(Platform.OS !== 'web' ? { storage: AsyncStorage } : {}),
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    lock: processLock,
  },
});

// Keep the session fresh only while the app is in the foreground (recommended for React Native).
if (Platform.OS !== 'web' && supabaseConfigured) {
  AppState.addEventListener('change', state => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
