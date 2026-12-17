import { router, useFocusEffect } from 'expo-router';
import { Fragment, useCallback } from 'react';
import { ScrollView, View } from 'react-native';
import { Badge, Button, Card, Footer, Icon, Sep, StepHeader, Txt, useToast } from '@/components/ui';
import { group, periodOf, season, shift } from '@/lib/data';
import { endTime, fmt, loc, sLabel, spots, totals } from '@/lib/logic';
import { rng } from '@/lib/range';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function Review() {
  const { c } = useTheme(); const toast = useToast();
  const { s, lang, mode, cart, bookings, taken, removeFromCart, startDraft, rebook, refreshSeats } = useStore();
  useFocusEffect(useCallback(() => { if (mode !== 'offline') refreshSeats(); }, [mode, refreshSeats]));

  if (!cart.length) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background }}>
        <StepHeader title={s.reviewTitle} step={3} />
        <View style={{ alignItems: 'center', gap: 8, padding: 32 }}>
          <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: c.muted, alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={26} color={c.mutedFg} /></View>
          <Txt w="600" size={18} center>{s.emptyCart}</Txt>
          <Txt muted center>{s.emptyCartSub}</Txt>
          <Button label={s.chooseClass} onPress={() => { startDraft(); router.replace('/book/class'); }} style={{ marginTop: 8 }} />
        </View>
      </View>
    );
  }

  const tt = totals(cart, bookings), pct = Math.round(tt.r * 100);
  const msg = tt.n === 1 ? s.disc1 : tt.n === 2 ? s.disc2 : s.disc3;
  // A class can fill up while a parent is still booking: flag it here instead of failing at payment.
  const isFull = (i: number) => {
    const it = cart[i];
    return spots(it.season, it.period, it.shift, it.group, taken.filter(x => x !== it)) < 1;
  };
  const anyFull = cart.some((_, i) => isFull(i));
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <StepHeader title={s.reviewTitle} step={3} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 12 }}>
        <Card>
          {cart.map((it, i) => {
            const g = group(it.group), sh = shift(it.shift);
            return (
              <Fragment key={`${it.child}-${i}`}>
                {i > 0 ? <Sep /> : null}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                  <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: g.color, alignItems: 'center', justifyContent: 'center' }}><Txt w="600" size={16} color="#fff" center>{it.child[0].toUpperCase()}</Txt></View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Txt w="600">{it.child}</Txt><Badge label={s.ageShort(it.age)} /></View>
                    <Txt size={13} muted>{`${loc(g, 'name', lang)} · ${sLabel(season(it.season), lang)} · ${loc(periodOf(it.season, it.period), 'name', lang)}`}</Txt>
                    <Txt size={13} muted>{`${loc(sh, 'dayLabel', lang)} · ${rng(sh.time, endTime(sh.time, g.mins))}`}</Txt>
                    {isFull(i) ? (
                      <View style={{ gap: 8, marginTop: 4 }}>
                        <Txt w="500" size={13} color={c.destructive}>{s.itemFull}</Txt>
                        <Button size="sm" label={s.chooseAnother} iconRight="arrow" style={{ alignSelf: 'flex-start' }}
                          onPress={() => { rebook(i); router.push('/book/class'); }} />
                      </View>
                    ) : null}
                  </View>
                  <View style={{ alignItems: 'flex-end', gap: 2 }}>
                    <Txt w="600">{fmt(it.price, lang)}</Txt>
                    <Button variant="ghost" size="icon" icon="trash" a11y={s.remove(it.child)} onPress={() => { removeFromCart(i); toast(s.tRemoved(it.child)); }} />
                  </View>
                </View>
              </Fragment>
            );
          })}
        </Card>
        <Button variant="outline" block icon="plus" label={s.addAnother} onPress={() => { startDraft({ keepTime: true }); router.push('/book/class'); }} />
        <Card pad style={{ gap: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Txt w="600" size={16}>{s.famTitle}</Txt>
            <Badge label={tt.r ? s.applied(pct) : s.notYet} variant={tt.r ? 'success' : 'secondary'} />
          </View>
          <View style={{ flexDirection: 'row', gap: 6 }}>
            <Tier n="1" label={s.child} deal={s.fullPrice} hit={tt.n >= 1} cur={tt.n === 1} />
            <Tier n="2" label={s.twoKids} deal={s.off(10)} hit={tt.n >= 2} cur={tt.n === 2} />
            <Tier n="3+" label={s.children} deal={s.off(15)} hit={tt.n >= 3} cur={tt.n >= 3} />
          </View>
          {tt.earlier.length ? <Txt size={13} color={c.success}>{s.famIncludes(tt.earlier.join(s.and))}</Txt> : null}
          <Txt size={13} muted>{msg}</Txt>
        </Card>
        <Card>
          <Row k={s.subtotal} v={fmt(tt.sub, lang)} />
          {tt.d ? <Row k={s.famDisc(pct)} v={`−${fmt(tt.d, lang)}`} tone={c.success} /> : null}
          <Sep />
          <Row k={s.total} v={fmt(tt.total, lang)} big />
        </Card>
      </ScrollView>
      <Footer>
        {anyFull ? <Txt size={13} color={c.destructive} center>{s.hRemoveFull}</Txt> : null}
        <Button size="lg" block label={`${s.toPay} · ${fmt(tt.total, lang)}`} iconRight="arrow" disabled={anyFull} onPress={() => router.push('/book/pay')} />
      </Footer>
    </View>
  );
}

function Tier({ n, label, deal, hit, cur }: { n: string; label: string; deal: string; hit: boolean; cur: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: 8, borderRadius: 10, borderWidth: cur ? 2 : 1, borderColor: hit ? c.success : c.border, backgroundColor: hit ? c.successSoft : c.card }}>
      <Txt w="600" size={18} color={hit ? c.success : c.foreground} center>{n}</Txt>
      <Txt size={11} color={hit ? c.success : c.mutedFg} center>{label}</Txt>
      <Txt w="600" size={12} color={hit ? c.success : c.foreground} center>{deal}</Txt>
    </View>
  );
}

function Row({ k, v, tone, big }: { k: string; v: string; tone?: string; big?: boolean }) {
  const { c } = useTheme();
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: big ? 14 : 10 }}>
      <Txt w={big ? '600' : '400'} size={big ? 17 : 14} color={tone ?? (big ? c.foreground : c.mutedFg)}>{k}</Txt>
      <Txt w={big ? '600' : '500'} size={big ? 17 : 14} color={tone}>{v}</Txt>
    </View>
  );
}
