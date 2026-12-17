import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Badge, Button, Card, Dialog, Icon, Sep, SwitchRow, Txt, useToast, type IconKey } from '@/components/ui';
import { BRING, group, periodOf, season, shift } from '@/lib/data';
import { comma, daysUntil, endTime, eveBefore, fday, loc, nextBooking, nextSession, range, sLabel, type Booking } from '@/lib/logic';
import { notifSupported } from '@/lib/notify';
import { rng } from '@/lib/range';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function Bookings() {
  const { c } = useTheme(); const insets = useSafeAreaInsets(); const toast = useToast();
  const { s, w, lang, bookings, startDraft, toggleReminder, clearBookings } = useStore();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const until = (d: Date) => { const n = daysUntil(d); return n <= 0 ? s.today : n === 1 ? s.tomorrow : s.inDays(n); };

  if (!bookings.length) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, paddingTop: insets.top + 20, paddingHorizontal: 16 }}>
        <Txt w="700" size={28}>{s.bookingsTitle}</Txt>
        <Txt muted>{s.bookingsSub}</Txt>
        <View style={{ alignItems: 'center', gap: 8, paddingVertical: 40 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.muted, alignItems: 'center', justifyContent: 'center' }}><Icon name="cal" size={26} color={c.mutedFg} /></View>
          <Txt w="600" size={18} center>{s.noBookings}</Txt>
          <Txt muted center style={{ maxWidth: 280 }}>{s.noBookingsSub}</Txt>
          <Button label={s.bookClass} onPress={() => { startDraft(); router.push('/book/class'); }} style={{ marginTop: 8 }} />
        </View>
      </View>
    );
  }

  const nb = nextBooking(bookings);
  const kidsN = new Set(bookings.map(b => b.child.toLowerCase())).size;
  const onToggle = async (id: string, k: 'eve' | 'hour') => {
    const r = await toggleReminder(id, k);
    if (!r.saved) toast(s.tSaveFailed, 'warning');
    else if (r.on && !r.allowed && notifSupported) toast(s.tNotifDenied, 'warning');
    else toast(r.on ? s.tRemOn : s.tRemOff, r.on ? 'success' : 'default');
  };

  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 16, paddingBottom: 130, gap: 12 }}>
      <View style={{ gap: 4, marginBottom: 4 }}>
        <Txt w="700" size={28}>{s.bookingsTitle}</Txt>
        <Txt muted>{`${w.kids(kidsN)} · ${w.classes(bookings.length)}`}</Txt>
      </View>

      {nb ? (() => {
        const g = group(nb.b.group), sh = shift(nb.b.shift);
        const anyOn = nb.b.rem.eve || nb.b.rem.hour;
        const remAt = nb.b.rem.eve ? `${fday(eveBefore(nb.d), lang)}${comma(lang)} ${s.pm7}` : s.hourBefore;
        return (
          <View style={{ backgroundColor: c.primary, borderRadius: 12, padding: 16, gap: 4 }}>
            <Txt w="500" size={12} color={c.primaryFg + 'CC'}>{s.nextClass}</Txt>
            <Txt w="600" size={22} color={c.primaryFg}>{nb.all.length > 1 ? nb.all.map(b => b.child).join(s.and) : `${nb.b.child} · ${loc(g, 'name', lang)}`}</Txt>
            <Txt w="500" color={c.primaryFg}>{`${fday(nb.d, lang)} · ${rng(sh.time, endTime(sh.time, g.mins))}`}</Txt>
            <View style={{ alignSelf: 'flex-start', marginTop: 6, paddingHorizontal: 10, height: 24, borderRadius: 999, backgroundColor: c.primaryFg, justifyContent: 'center' }}>
              <Txt w="600" size={12} color={c.primary}>{until(nb.d)}</Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 10, paddingTop: 12, borderTopWidth: 1, borderTopColor: c.primaryFg + '33' }}>
              <Icon name="bell" size={16} color={c.primaryFg} />
              <Txt w="500" size={13} color={c.primaryFg}>{anyOn ? s.reminderAt(remAt) : s.remOff}</Txt>
            </View>
          </View>
        );
      })() : null}

      {bookings.map(b => <BookingCard key={b.id} b={b} onToggle={onToggle} until={until} />)}

      <Button variant="ghost" icon="trash" label={s.clear} onPress={() => setConfirmOpen(true)} style={{ alignSelf: 'center' }} />
      <Dialog open={confirmOpen} title={s.clearTitle} desc={s.clearDesc} cancel={s.cancel} confirm={s.confirmClear}
        onCancel={() => setConfirmOpen(false)}
        onConfirm={async () => { setConfirmOpen(false); const ok = await clearBookings(); toast(ok ? s.tCleared : s.tClearFailed, ok ? 'success' : 'warning'); }} />
    </ScrollView>
  );
}

function BookingCard({ b, onToggle, until }: { b: Booking; onToggle: (id: string, k: 'eve' | 'hour') => void; until: (d: Date) => string }) {
  const { c } = useTheme(); const { s, w, lang } = useStore();
  const g = group(b.group), se = season(b.season), p = periodOf(b.season, b.period), sh = shift(b.shift), n = nextSession(b);
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 16 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: g.color, alignItems: 'center', justifyContent: 'center' }}><Txt w="600" size={16} color="#fff" center>{b.child[0].toUpperCase()}</Txt></View>
        <View style={{ flex: 1 }}>
          <Txt w="600" size={16}>{b.child}</Txt>
          <Txt size={13} muted>{`${loc(g, 'name', lang)} · ${s.agesLower(g.min, g.max)}`}</Txt>
        </View>
        <Badge label={s.paidTag} variant="success" icon="check" />
      </View>
      <View style={{ gap: 10, paddingHorizontal: 16, paddingBottom: 14 }}>
        <Row icon="cal" main={`${sLabel(se, lang)} · ${loc(p, 'name', lang)}`} sub={`${range(p.start, p.end, lang)} · ${w.weeks(p.weeks)}`} />
        <Row icon="clock" main={`${loc(sh, 'dayLabel', lang)} · ${rng(sh.time, endTime(sh.time, g.mins))}`} sub={s.minClass(g.mins)} />
        <Row icon="pin" main={loc(g, 'pool', lang)} />
        <Row icon="star" main={n ? s.nextAt(fday(n, lang)) : s.seasonDone} sub={n ? until(n) : undefined} />
      </View>
      <Sep />
      <View style={{ paddingHorizontal: 16, paddingVertical: 8 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: 4 }}><Icon name="bell" size={14} color={c.mutedFg} /><Txt w="500" size={13} muted>{s.reminders}</Txt></View>
        <SwitchRow label={s.remEve} value={b.rem.eve} onChange={() => onToggle(b.id, 'eve')} />
        <SwitchRow label={s.remHour} value={b.rem.hour} onChange={() => onToggle(b.id, 'hour')} />
      </View>
      <Sep />
      <View style={{ padding: 16, gap: 8 }}>
        <Txt w="500" size={13} muted>{s.bringTitle}</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>{BRING[lang].map(x => <Badge key={x} label={x} />)}</View>
      </View>
    </Card>
  );
}

function Row({ icon, main, sub }: { icon: IconKey; main: string; sub?: string }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', gap: 10 }}>
      <View style={{ paddingTop: 2 }}><Icon name={icon} size={16} color={c.mutedFg} /></View>
      <View style={{ flex: 1 }}><Txt size={14}>{main}</Txt>{sub ? <Txt size={13} muted>{sub}</Txt> : null}</View>
    </View>
  );
}
