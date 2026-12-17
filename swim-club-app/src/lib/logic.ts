import { CAP, CUR, FULL_SAMPLE, SEASONS, SHIFTS, group, periodOf, season, shift, type Lang, type Season } from './data';

export interface CartItem { child: string; age: number; season: string; period: string; shift: string; group: string; price: number }
export interface Booking extends CartItem { id: string; ref: string; rem: { eve: boolean; hour: boolean }; notifIds?: string[] }
export interface Draft { season: string; period: string | null; shift: string | null; groups: string[] }
export interface Kid { group: string; name: string; age: number }

/* ---------- localized helpers ---------- */
export const loc = <T extends object>(o: T, k: string, lang: Lang): string => {
  const r = o as Record<string, unknown>;
  return String(lang === 'ar' && r[k + 'Ar'] != null ? r[k + 'Ar'] : r[k]);
};
export const sLabel = (s: Season, lang: Lang) => `${loc(s, 'name', lang)} ${s.year}`;
export const comma = (lang: Lang) => (lang === 'ar' ? '،' : ',');
const D = (s: string) => new Date(s + 'T00:00:00');
export const fdate = (d: Date, lang: Lang, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }) =>
  d.toLocaleDateString(lang === 'ar' ? 'ar-u-nu-latn' : 'en-GB', o);
export const fday = (d: Date, lang: Lang) => fdate(d, lang, { weekday: 'short', day: 'numeric', month: 'short' });
export const range = (a: string, b: string, lang: Lang) => `${fdate(D(a), lang)} – ${fdate(D(b), lang)}`;
export const fmt = (v: number, lang: Lang) =>
  `${(Math.round(v * 1000) / 1000).toLocaleString('en', { maximumFractionDigits: 3 })} ${CUR[lang]}`;
const pad2 = (n: number) => String(n).padStart(2, '0');
export const endTime = (tm: string, mins: number) => {
  const [h, m] = tm.split(':').map(Number); const x = h * 60 + m + mins;
  return `${pad2(Math.floor(x / 60))}:${pad2(x % 60)}`;
};

/* ---------- pricing and family discount ---------- */
export const price = (gId: string, sId: string, pId: string) => group(gId).weekly * periodOf(sId, pId).weeks;
export const childCount = (items: { child: string }[]) => new Set(items.map(i => i.child.trim().toLowerCase())).size;
export const discRate = (n: number) => (n >= 3 ? 0.15 : n === 2 ? 0.1 : 0);
/** Prices for the basket. The family discount counts every child the family has in the same season,
 *  including children already booked earlier (`booked`), exactly like the server's place_order(). */
export function totals(cart: CartItem[], booked: { child: string; season: string }[] = []) {
  const sub = cart.reduce((a, i) => a + i.price, 0);
  const seasons = new Set(cart.map(i => i.season));
  const key = (n: string) => n.trim().toLowerCase();
  const inCart = new Set(cart.map(i => key(i.child)));
  const earlier = [...new Map(booked.filter(b => seasons.has(b.season) && !inCart.has(key(b.child))).map(b => [key(b.child), b.child.trim()])).values()];
  const n = inCart.size + earlier.length, r = discRate(n);
  const d = Math.round(sub * r * 1000) / 1000;
  return { sub, n, r, d, total: sub - d, earlier };
}

/* ---------- capacity: CAP children per class; a full-season place uses a seat in both periods ---------- */
function sampleTaken(sId: string, pId: string, shId: string, gId: string) {
  const key = `${sId}|${pId}|${shId}|${gId}`;
  if (key in FULL_SAMPLE) return FULL_SAMPLE[key];
  let h = 0; for (const c of key) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return 2 + (h % 6);
}
/* Live seats from Supabase (seats left per class, already counting every parent's paid bookings).
   When it is set, `taken` passed to spots() should be only this parent's unpaid basket. */
let LIVE: Record<string, number> | null = null;
export const setLiveAvailability = (m: Record<string, number> | null) => { LIVE = m; };
export const hasLiveAvailability = () => LIVE !== null;

export function spots(sId: string, pId: string, shId: string, gId: string, taken: CartItem[]): number {
  if (pId === 'full') return Math.min(spots(sId, 'p1', shId, gId, taken), spots(sId, 'p2', shId, gId, taken));
  const own = taken.filter(i => i.season === sId && i.shift === shId && i.group === gId && (i.period === pId || i.period === 'full')).length;
  if (LIVE) return Math.max(0, (LIVE[`${sId}|${pId}|${shId}|${gId}`] ?? 0) - own);
  return Math.max(0, CAP - sampleTaken(sId, pId, shId, gId) - own);
}
export interface Alt { s: string; p: string; sh: string; n: number }
/** Nearest classes for this age group with room: other times, then other periods, then other seasons. */
export function alternatives(gId: string, sId: string, pId: string, shId: string, taken: CartItem[], max = 3): Alt[] {
  const out: Alt[] = [], seen = new Set<string>();
  const add = (s: string, p: string, sh: string) => {
    const k = `${s}|${p}|${sh}`; if (seen.has(k) || (s === sId && p === pId && sh === shId)) return; seen.add(k);
    const n = spots(s, p, sh, gId, taken); if (n > 0) out.push({ s, p, sh, n });
  };
  SHIFTS.forEach(sh => add(sId, pId, sh.id));
  season(sId).periods.forEach(p => { add(sId, p.id, shId); SHIFTS.forEach(sh => add(sId, p.id, sh.id)); });
  SEASONS.filter(s => s.id !== sId).forEach(s => { add(s.id, pId, shId); s.periods.forEach(p => SHIFTS.forEach(sh => add(s.id, p.id, sh.id))); });
  return out.slice(0, max);
}

/* ---------- schedule ---------- */
export function sessions(b: CartItem): Date[] {
  const p = periodOf(b.season, b.period), sh = shift(b.shift);
  const [h, m] = sh.time.split(':').map(Number);
  const out: Date[] = [], d = D(p.start), end = D(p.end);
  while (d <= end) {
    if (sh.days.includes(d.getDay())) { const x = new Date(d); x.setHours(h, m, 0, 0); out.push(x); }
    d.setDate(d.getDate() + 1);
  }
  return out;
}
export const nextSession = (b: CartItem) => sessions(b).find(x => x > new Date()) ?? null;
/** The next class, plus every child who swims at that same moment (siblings often share a time). */
export function nextBooking(bookings: Booking[]) {
  let best: { b: Booking; d: Date } | null = null;
  for (const b of bookings) { const d = nextSession(b); if (d && (!best || d < best.d)) best = { b, d }; }
  if (!best) return null;
  const at = best.d.getTime();
  const all = bookings.filter(b => nextSession(b)?.getTime() === at);
  return { ...best, all };
}
export function daysUntil(d: Date) {
  const now = new Date();
  const a = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const b = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((b.getTime() - a.getTime()) / 864e5);
}
export function eveBefore(d: Date) { const x = new Date(d); x.setDate(x.getDate() - 1); x.setHours(19, 0, 0, 0); return x; }
