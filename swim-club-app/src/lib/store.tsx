import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { SEASONS, group, type Lang } from './data';
import { STRINGS, words } from './i18n';
import { totals, type Booking, type CartItem, type Draft, type Kid } from './logic';
import { cancelReminders, ensurePermission, scheduleReminders } from './notify';

export interface Order { ref: string; total: number; discount: number; items: Booking[] }

const freshDraft = (season?: string): Draft => ({ season: season ?? SEASONS[0].id, period: null, shift: null, groups: [] });
export const newKid = (g: string): Kid => { const G = group(g); return { group: g, name: '', age: Math.min(G.min + 1, G.max) }; };

function useStoreValue() {
  const [ready, setReady] = useState(false);
  const [lang, setLangState] = useState<Lang>('en');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [draft, setDraft] = useState<Draft>(freshDraft());
  const [kids, setKids] = useState<Kid[]>([]);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  /* load saved language, basket and bookings */
  useEffect(() => {
    (async () => {
      try {
        const [l, c, b] = await AsyncStorage.multiGet(['sc_lang', 'sc_cart', 'sc_bookings']);
        if (l[1] === 'ar' || l[1] === 'en') setLangState(l[1]);
        if (c[1]) setCart(JSON.parse(c[1]));
        if (b[1]) setBookings(JSON.parse(b[1]));
      } catch { /* start empty if storage is unavailable */ }
      setReady(true);
    })();
  }, []);
  useEffect(() => { if (ready) AsyncStorage.setItem('sc_cart', JSON.stringify(cart)).catch(() => {}); }, [cart, ready]);
  useEffect(() => { if (ready) AsyncStorage.setItem('sc_bookings', JSON.stringify(bookings)).catch(() => {}); }, [bookings, ready]);

  const setLang = useCallback((l: Lang) => { setLangState(l); AsyncStorage.setItem('sc_lang', l).catch(() => {}); }, []);
  const taken = useMemo(() => [...bookings, ...cart], [bookings, cart]);

  const startDraft = useCallback((opts: { season?: string; group?: string; keepTime?: boolean } = {}) => {
    setDraft(d => opts.keepTime ? { ...d, groups: [] } : { ...freshDraft(opts.season ?? d.season), groups: opts.group ? [opts.group] : [] });
    setKids([]);
  }, []);

  const addToCart = useCallback((items: CartItem[]) => setCart(c => [...c, ...items]), []);
  const removeFromCart = useCallback((i: number) => setCart(c => c.filter((_, j) => j !== i)), []);

  /** Turn the basket into paid bookings and schedule phone reminders. Returns whether reminders are allowed. */
  const pay = useCallback(async (): Promise<boolean> => {
    const tt = totals(cart);
    const ref = 'SC-' + Math.floor(10000 + Math.random() * 89999);
    let items: Booking[] = cart.map((it, i) => ({ ...it, id: `${ref}-${i}`, ref, rem: { eve: true, hour: true } }));
    const allowed = await ensurePermission().catch(() => false);
    if (allowed) items = await Promise.all(items.map(async b => ({ ...b, notifIds: await scheduleReminders(b, lang).catch(() => []) })));
    setBookings(bs => [...bs, ...items]);
    setLastOrder({ ref, total: tt.total, discount: tt.d, items });
    setCart([]);
    return allowed;
  }, [cart, lang]);

  const toggleReminder = useCallback(async (id: string, k: 'eve' | 'hour') => {
    const b = bookings.find(x => x.id === id); if (!b) return { on: false, allowed: true };
    const next: Booking = { ...b, rem: { ...b.rem, [k]: !b.rem[k] } };
    await cancelReminders(b.notifIds).catch(() => {});
    const allowed = next.rem[k] ? await ensurePermission().catch(() => false) : true;
    next.notifIds = allowed ? await scheduleReminders(next, lang).catch(() => []) : [];
    setBookings(bs => bs.map(x => (x.id === id ? next : x)));
    return { on: next.rem[k], allowed };
  }, [bookings, lang]);

  const clearBookings = useCallback(async () => {
    await Promise.all(bookings.map(b => cancelReminders(b.notifIds).catch(() => {})));
    setBookings([]);
  }, [bookings]);

  return {
    ready, lang, setLang, s: STRINGS[lang], w: words(lang), rtl: lang === 'ar',
    cart, bookings, taken, draft, setDraft, kids, setKids, lastOrder,
    startDraft, addToCart, removeFromCart, pay, toggleReminder, clearBookings,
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
