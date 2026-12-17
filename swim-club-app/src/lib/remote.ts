import type { Booking, CartItem } from './logic';
import { supabase, supabaseConfigured } from './supabase';

/* Everything the app reads from or writes to Supabase. */

export type SessionResult = { ok: true } | { ok: false; reason: 'not_configured' | 'anonymous_disabled' | 'offline' };

/** Every parent gets a private account without typing anything (anonymous sign-in), so the
 *  database can keep each family's bookings separate. It can be upgraded to email later. */
export async function ensureSession(): Promise<SessionResult> {
  if (!supabaseConfigured) return { ok: false, reason: 'not_configured' };
  try {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      // Check the saved login still belongs to a real account (it may have been deleted or revoked).
      const { error } = await supabase.auth.getUser();
      if (!error) return { ok: true };
      const gone = typeof error.status === 'number' && error.status >= 400 && error.status < 500;
      if (!gone) return { ok: true }; // just a network hiccup: keep the saved login
      await supabase.auth.signOut({ scope: 'local' }).catch(() => {}); // forget it and start a fresh private account
    }
    const { error } = await supabase.auth.signInAnonymously();
    if (!error) return { ok: true };
    return { ok: false, reason: /anonymous/i.test(error.message) ? 'anonymous_disabled' : 'offline' };
  } catch {
    return { ok: false, reason: 'offline' };
  }
}

export const classKey = (s: string, p: string, sh: string, g: string) => `${s}|${p}|${sh}|${g}`;

/** Seats left in every class, counted across all parents (names are never returned). */
export async function fetchAvailability(): Promise<Record<string, number> | null> {
  if (!supabaseConfigured) return null;
  const { data, error } = await supabase.rpc('class_availability');
  if (error || !data) return null;
  const map: Record<string, number> = {};
  for (const r of data as { season_id: string; period_id: string; shift_id: string; group_id: string; seats_left: number }[]) {
    map[classKey(r.season_id, r.period_id, r.shift_id, r.group_id)] = r.seats_left;
  }
  return map;
}

interface BookingRow {
  id: string; child_name: string; child_age: number; season_id: string; period_id: string; shift_id: string; group_id: string;
  price: number | string; rem_eve: boolean; rem_hour: boolean; orders: { ref: string } | null;
}

/** This parent's paid bookings (Row Level Security returns only their own). */
export async function fetchBookings(): Promise<Booking[] | null> {
  const { data, error } = await supabase
    .from('bookings')
    .select('id, child_name, child_age, season_id, period_id, shift_id, group_id, price, rem_eve, rem_hour, orders(ref)')
    .order('created_at', { ascending: true });
  if (error || !data) return null;
  return (data as unknown as BookingRow[]).map(r => ({
    id: r.id, ref: r.orders?.ref ?? '', child: r.child_name, age: r.child_age, season: r.season_id, period: r.period_id,
    shift: r.shift_id, group: r.group_id, price: Number(r.price), rem: { eve: r.rem_eve, hour: r.rem_hour },
  }));
}

export type OrderError =
  | { code: 'CLASS_FULL'; classKey: string } | { code: 'CHILD_ALREADY_BOOKED'; child: string }
  | { code: 'AGE_NOT_IN_GROUP' } | { code: 'TOO_MANY_CHILDREN'; max: number } | { code: 'SIGN_IN_REQUIRED' } | { code: 'PARENT_DETAILS_REQUIRED' } | { code: 'UNKNOWN'; message: string };

/** Books the basket in one step. The database checks seats under a lock and computes prices and the family discount. */
export async function placeOrder(cart: CartItem[]):
  Promise<{ ok: true; ref: string; total: number; discount: number } | { ok: false; error: OrderError }> {
  const items = cart.map(i => ({ child: i.child, age: i.age, season: i.season, period: i.period, shift: i.shift, group: i.group }));
  const { data, error } = await supabase.rpc('place_order', { p_items: items });
  if (error) {
    const m = error.message ?? '';
    if (m.startsWith('CLASS_FULL:')) return { ok: false, error: { code: 'CLASS_FULL', classKey: m.slice('CLASS_FULL:'.length) } };
    if (m.startsWith('CHILD_ALREADY_BOOKED:')) return { ok: false, error: { code: 'CHILD_ALREADY_BOOKED', child: m.slice('CHILD_ALREADY_BOOKED:'.length) } };
    if (m.startsWith('TOO_MANY_CHILDREN:')) return { ok: false, error: { code: 'TOO_MANY_CHILDREN', max: Number(m.slice('TOO_MANY_CHILDREN:'.length)) || 6 } };
    if (m.includes('AGE_NOT_IN_GROUP')) return { ok: false, error: { code: 'AGE_NOT_IN_GROUP' } };
    if (m.includes('SIGN_IN_REQUIRED')) return { ok: false, error: { code: 'SIGN_IN_REQUIRED' } };
    if (m.includes('PARENT_DETAILS_REQUIRED')) return { ok: false, error: { code: 'PARENT_DETAILS_REQUIRED' } };
    return { ok: false, error: { code: 'UNKNOWN', message: m } };
  }
  const r = data as { ref: string; total: number | string; discount: number | string };
  return { ok: true, ref: r.ref, total: Number(r.total), discount: Number(r.discount) };
}

export interface Parent { name: string; phone: string }

/** The parent's saved contact details, if they have booked before. */
export async function fetchParent(): Promise<Parent | null> {
  const { data } = await supabase.from('parents').select('full_name, phone').maybeSingle();
  return data ? { name: data.full_name as string, phone: data.phone as string } : null;
}

/** Save (or update) the parent's name and mobile, entered once at checkout. */
export async function saveParent(p: Parent) {
  const { data: u } = await supabase.auth.getUser();
  if (!u.user) return false;
  const { error } = await supabase.from('parents')
    .upsert({ user_id: u.user.id, full_name: p.name.trim(), phone: p.phone, updated_at: new Date().toISOString() });
  return !error;
}

export async function saveReminder(id: string, k: 'eve' | 'hour', on: boolean) {
  const { error } = await supabase.from('bookings').update(k === 'eve' ? { rem_eve: on } : { rem_hour: on }).eq('id', id);
  return !error;
}

/** Removes all of this parent's orders (their bookings go with them). */
export async function deleteMyOrders() {
  const { data } = await supabase.auth.getUser();
  if (!data.user) return false;
  const { error } = await supabase.from('orders').delete().eq('user_id', data.user.id);
  return !error;
}
