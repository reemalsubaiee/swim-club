import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { SEASONS, group, type Lang } from './data';
import { STRINGS, words } from './i18n';
import { setLiveAvailability, totals, type Booking, type CartItem, type Draft, type Kid } from './logic';
import { cancelReminders, ensurePermission, scheduleReminders } from './notify';
import {
  deleteMyOrders, ensureSession, fetchAvailability, fetchBookings, fetchParent, placeOrder, saveParent, saveReminder,
  type OrderError, type Parent,
} from './remote';

export interface Order { ref: string; total: number; discount: number; items: Booking[]; reminders: boolean }
/** online: Supabase reachable and signed in. seats-only: live seats, but booking needs anonymous sign-in turned on. offline: sample data on this device. */
export type Mode = 'online' | 'seats-only' | 'offline';
export type PayResult = { ok: true; reminders: boolean } | { ok: false; error: OrderError };

const freshDraft = (season?: string): Draft => ({ season: season ?? SEASONS[0].id, period: null, shift: null, groups: [] });
export const newKid = (g: string): Kid => { const G = group(g); return { group: g, name: '', age: Math.min(G.min + 1, G.max) }; };
type NotifMap = Record<string, string[]>; // booking id -> scheduled notification ids (device-only)

function useStoreValue() {
  const [ready, setReady] = useState(false);
  const [mode, setModeState] = useState<Mode>('offline');
  const modeRef = useRef<Mode>('offline');
  const setMode = (m: Mode) => { modeRef.current = m; setModeState(m); };
  const [lang, setLangState] = useState<Lang>('en');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [draft, setDraft] = useState<Draft>(freshDraft());
  const [kids, setKids] = useState<Kid[]>([]);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);
  const [seatsVersion, setSeatsVersion] = useState(0);
  const [parent, setParent] = useState<Parent | null>(null);
  const notifs = useRef<NotifMap>({});

  const saveNotifs = () => AsyncStorage.setItem('sc_notifs', JSON.stringify(notifs.current)).catch(() => {});
  const withNotifs = (bs: Booking[]) => bs.map(b => ({ ...b, notifIds: notifs.current[b.id] ?? b.notifIds }));

  const refreshSeats = useCallback(async () => {
    const live = await fetchAvailability().catch(() => null);
    setLiveAvailability(live);
    setSeatsVersion(v => v + 1);
    return live !== null;
  }, []);

  /* Start up: show the app at once from what's saved on the phone, then connect to Supabase in the background
     (live seats, a private account, this parent's bookings and details). Payment waits for this to finish. */
  const startup = useRef<Promise<void> | null>(null);
  useEffect(() => {
    startup.current = (async () => {
      try {
        const [l, c, b, n, p] = await AsyncStorage.multiGet(['sc_lang', 'sc_cart', 'sc_bookings', 'sc_notifs', 'sc_parent']);
        if (l[1] === 'ar' || l[1] === 'en') setLangState(l[1]);
        if (c[1]) setCart(JSON.parse(c[1]));
        if (n[1]) notifs.current = JSON.parse(n[1]);
        if (b[1]) setBookings(JSON.parse(b[1]));
        if (p[1]) setParent(JSON.parse(p[1]));
      } catch { /* start empty if storage is unavailable */ }
      setReady(true);
      const live = await refreshSeats();
      const session = live ? await ensureSession() : { ok: false as const, reason: 'offline' as const };
      if (session.ok) {
        const [remote, prof] = await Promise.all([fetchBookings().catch(() => null), fetchParent().catch(() => null)]);
        if (remote) setBookings(withNotifs(remote));
        if (prof) { setParent(prof); AsyncStorage.setItem('sc_parent', JSON.stringify(prof)).catch(() => {}); }
        setMode('online');
      } else {
        setMode(live ? 'seats-only' : 'offline');
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem('sc_cart', JSON.stringify(cart)).catch(() => {}); }, [cart, ready]);
  useEffect(() => { if (ready) AsyncStorage.setItem('sc_bookings', JSON.stringify(bookings)).catch(() => {}); }, [bookings, ready]);

  const setLang = useCallback((l: Lang) => { setLangState(l); AsyncStorage.setItem('sc_lang', l).catch(() => {}); }, []);
  /* Seats used by this parent that the seat count doesn't include yet. With live seats, paid bookings are already counted. */
  const taken = useMemo(
    () => (mode === 'offline' ? [...bookings, ...cart] : cart),
    // seatsVersion re-runs consumers when live seats change
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [bookings, cart, mode, seatsVersion],
  );

  const startDraft = useCallback((opts: { season?: string; group?: string; keepTime?: boolean } = {}) => {
    setDraft(d => opts.keepTime ? { ...d, groups: [] } : { ...freshDraft(opts.season ?? d.season), groups: opts.group ? [opts.group] : [] });
    setKids([]);
  }, []);

  const addToCart = useCallback((items: CartItem[]) => setCart(c => [...c, ...items]), []);
  const removeFromCart = useCallback((i: number) => setCart(c => c.filter((_, j) => j !== i)), []);
  /** A class filled up: take this child out of the basket and reopen the class picker on the same choice,
   *  with the child's name and age kept, so the "Available instead" options are one tap away. */
  const rebook = useCallback((i: number) => {
    const it = cart[i]; if (!it) return;
    setCart(c => c.filter((_, j) => j !== i));
    setDraft({ season: it.season, period: it.period, shift: it.shift, groups: [it.group] });
    setKids([{ group: it.group, name: it.child, age: it.age }]);
  }, [cart]);

  const scheduleAll = async (items: Booking[]) => {
    const allowed = await ensurePermission().catch(() => false);
    if (!allowed) return { items, allowed };
    const out = await Promise.all(items.map(async b => {
      const ids = await scheduleReminders(b, lang).catch(() => [] as string[]);
      notifs.current[b.id] = ids;
      return { ...b, notifIds: ids };
    }));
    saveNotifs();
    return { items: out, allowed };
  };

  /** Book the basket for this parent. Online: the database checks seats, prices and the discount in one step. */
  const pay = useCallback(async (who: Parent): Promise<PayResult> => {
    await startup.current; // finish connecting first if the parent was very quick
    const m = modeRef.current;
    if (m === 'seats-only') return { ok: false, error: { code: 'SIGN_IN_REQUIRED' } };
    setParent(who); AsyncStorage.setItem('sc_parent', JSON.stringify(who)).catch(() => {});
    if (m === 'online') {
      // make sure this browser's private account still exists before saving anything (recovers a stale login)
      const session = await ensureSession();
      if (!session.ok) {
        return { ok: false, error: session.reason === 'anonymous_disabled' ? { code: 'SIGN_IN_REQUIRED' } : { code: 'UNKNOWN', message: session.reason } };
      }
      if (!(await saveParent(who).catch(() => false))) return { ok: false, error: { code: 'UNKNOWN', message: 'parent' } };
      const r = await placeOrder(cart);
      if (!r.ok) { await refreshSeats(); return r; }
      const all = (await fetchBookings().catch(() => null)) ?? [];
      const { items, allowed } = await scheduleAll(all.filter(b => b.ref === r.ref));
      setBookings(withNotifs(all).map(b => items.find(x => x.id === b.id) ?? b));
      setLastOrder({ ref: r.ref, total: r.total, discount: r.discount, items, reminders: allowed });
      setCart([]);
      await refreshSeats();
      return { ok: true, reminders: allowed };
    }
    // Offline demo: keep everything on this device.
    const tt = totals(cart, bookings);
    const ref = 'SC-' + Math.floor(10000 + Math.random() * 89999);
    const { items, allowed } = await scheduleAll(cart.map((it, i) => ({ ...it, id: `${ref}-${i}`, ref, rem: { eve: true, hour: true } })));
    setBookings(bs => [...bs, ...items]);
    setLastOrder({ ref, total: tt.total, discount: tt.d, items, reminders: allowed });
    setCart([]);
    return { ok: true, reminders: allowed };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cart, lang, refreshSeats]);

  /** Ask for notification permission again (from the success screen) and schedule reminders for the last order. */
  const enableReminders = useCallback(async () => {
    if (!lastOrder) return false;
    const { items, allowed } = await scheduleAll(lastOrder.items);
    if (allowed) {
      setBookings(bs => bs.map(b => items.find(x => x.id === b.id) ?? b));
      setLastOrder({ ...lastOrder, items, reminders: true });
    }
    return allowed;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lastOrder, lang]);

  const toggleReminder = useCallback(async (id: string, k: 'eve' | 'hour') => {
    const b = bookings.find(x => x.id === id); if (!b) return { on: false, allowed: true, saved: false };
    const next: Booking = { ...b, rem: { ...b.rem, [k]: !b.rem[k] } };
    const saved = mode === 'online' ? await saveReminder(id, k, next.rem[k]).catch(() => false) : true;
    if (!saved) return { on: b.rem[k], allowed: true, saved: false };
    await cancelReminders(b.notifIds).catch(() => {});
    const allowed = next.rem[k] ? await ensurePermission().catch(() => false) : true;
    next.notifIds = allowed ? await scheduleReminders(next, lang).catch(() => []) : [];
    notifs.current[id] = next.notifIds; saveNotifs();
    setBookings(bs => bs.map(x => (x.id === id ? next : x)));
    return { on: next.rem[k], allowed, saved: true };
     
  }, [bookings, lang, mode]);

  const clearBookings = useCallback(async () => {
    if (mode === 'online' && !(await deleteMyOrders().catch(() => false))) return false;
    await Promise.all(bookings.map(b => cancelReminders(b.notifIds).catch(() => {})));
    notifs.current = {}; saveNotifs();
    setBookings([]);
    if (mode === 'online') await refreshSeats();
    return true;
     
  }, [bookings, mode, refreshSeats]);

  return {
    ready, mode, lang, setLang, s: STRINGS[lang], w: words(lang), rtl: lang === 'ar',
    cart, bookings, taken, draft, setDraft, kids, setKids, lastOrder, parent,
    startDraft, addToCart, removeFromCart, rebook, pay, enableReminders, toggleReminder, clearBookings, refreshSeats,
  };
}

type Store = ReturnType<typeof useStoreValue>;
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const value = useStoreValue();
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStore must be used inside StoreProvider');
  return v;
}
