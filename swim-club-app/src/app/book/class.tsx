import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, type ComponentRef, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { FullBox, Ticket, altLabel } from '@/components/booking';
import { Badge, Button, Footer, Icon, StepHeader, Txt, useToast } from '@/components/ui';
import { GROUPS, SEASONS, SHIFTS, group, season, shift } from '@/lib/data';
import { fmt, loc, price, range, sLabel, spots, type Alt } from '@/lib/logic';
import { newKid, useStore } from '@/lib/store';
import { RADIUS, useTheme } from '@/lib/theme';

export default function ChooseClass() {
  const { c } = useTheme(); const toast = useToast();
  const { s, w, lang, mode, draft: d, setDraft, setKids, taken, refreshSeats } = useStore();
  // Fetch fresh seat counts every time this screen opens, so parents see what other families just booked.
  useFocusEffect(useCallback(() => { if (mode !== 'offline') refreshSeats(); }, [mode, refreshSeats]));
  const scroll = useRef<ComponentRef<typeof ScrollView>>(null);
  const ys = useRef<Record<string, number>>({});
  const scrollTo = (k: string, delay = 60) => setTimeout(() => scroll.current?.scrollTo({ y: Math.max(0, (ys.current[k] ?? 0) - 12), animated: true }), delay);
  // Opened with a class already chosen (e.g. "Choose another time"): jump straight to the age groups and alternatives.
  useEffect(() => {
    if (d.period && d.shift && d.groups.length) scrollTo('group', 350);
    // run once when the screen opens
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const n = d.groups.length;
  const ready = !!(d.period && d.shift && n);
  const fullG = ready ? d.groups.filter(id => spots(d.season, d.period!, d.shift!, id, taken) === 0) : [];

  const toggleGroup = (g: string) => {
    if (d.groups.includes(g)) return setDraft({ ...d, groups: d.groups.filter(x => x !== g) });
    if (d.period && d.shift && spots(d.season, d.period, d.shift, g, taken) === 0) return toast(s.tFullPick(loc(group(g), 'name', lang)), 'warning');
    setDraft({ ...d, groups: [...d.groups, g] });
  };
  const pickAlt = (g: string, a: Alt) => {
    const label = altLabel(a, d, lang);
    setDraft({ season: a.s, period: a.p, shift: a.sh, groups: d.groups.includes(g) ? d.groups : [...d.groups, g] });
    toast(s.tMoved(label), 'success'); scrollTo('group');
  };
  const next = () => {
    setKids(prev => {
      const kept = prev.filter(k => d.groups.includes(k.group));
      d.groups.forEach(g => { if (!kept.some(k => k.group === g)) kept.push(newKid(g)); });
      return kept;
    });
    router.push('/book/children');
  };

  const setY = (id: string, y: number) => { ys.current[id] = y; };

  const sh = d.shift ? shift(d.shift) : null;
  const total = ready ? d.groups.reduce((a, id) => a + price(id, d.season, d.period!), 0) : 0;
  const names = GROUPS.filter(g => d.groups.includes(g.id)).map(g => loc(g, 'name', lang)).join(' + ');

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <StepHeader title={s.pickTitle} step={1} />
      <ScrollView showsVerticalScrollIndicator={false} ref={scroll} contentContainerStyle={{ padding: 16, paddingTop: 0, gap: 10, paddingBottom: 24 }}>
        <Question onY={setY} id="season" done num={1} title={s.season} />
        <View style={{ flexDirection: 'row', gap: 4, padding: 4, borderRadius: RADIUS, backgroundColor: c.muted }}>
          {SEASONS.map(x => {
            const on = x.id === d.season;
            return (
              <Pressable key={x.id} onPress={() => setDraft({ ...d, season: x.id })} accessibilityRole="tab" accessibilityState={{ selected: on }}
                style={{ flex: 1, height: 38, borderRadius: RADIUS - 3, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? c.card : 'transparent', shadowColor: '#0F172A', shadowOpacity: on ? 0.1 : 0, shadowRadius: 3, shadowOffset: { width: 0, height: 1 }, elevation: on ? 1 : 0 }}>
                <Txt w="500" size={14} color={on ? c.foreground : c.mutedFg} center>{sLabel(x, lang)}</Txt>
              </Pressable>
            );
          })}
        </View>

        <Question onY={setY} id="period" done={!!d.period} num={2} title={s.period} />
        {season(d.season).periods.map(p => {
          const on = p.id === d.period;
          return (
            <Selectable key={p.id} on={on} label={`${loc(p, 'name', lang)}, ${range(p.start, p.end, lang)}, ${w.weeks(p.weeks)}`} onPress={() => { setDraft({ ...d, period: p.id }); if (!d.shift) scrollTo('shift'); }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, minHeight: 62 }}>
                <View style={{ width: 18, height: 18, borderRadius: 9, borderWidth: 1.5, borderColor: c.primary, alignItems: 'center', justifyContent: 'center' }}>
                  {on ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: c.primary }} /> : null}
                </View>
                <View style={{ flex: 1 }}>
                  <Txt w="600">{loc(p, 'name', lang)}</Txt>
                  <Txt size={13} muted>{range(p.start, p.end, lang)}</Txt>
                </View>
                <Badge label={w.weeks(p.weeks)} />
              </View>
            </Selectable>
          );
        })}

        <Question onY={setY} id="shift" done={!!d.shift} num={3} title={s.time} />
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {SHIFTS.map(x => {
            const on = x.id === d.shift;
            return (
              <Selectable key={x.id} on={on} style={{ flex: 1 }} label={`${loc(x, 'name', lang)}, ${loc(x, 'dayLabel', lang)} ${x.time}`} onPress={() => { setDraft({ ...d, shift: x.id }); if (!d.groups.length) scrollTo('group'); }}>
                <View style={{ padding: 12, gap: 2, minHeight: 108 }}>
                  <View style={{ marginBottom: 6 }}><Icon name={x.icon} size={18} color={on ? c.primary : c.mutedFg} /></View>
                  <Txt w="600" size={14}>{loc(x, 'name', lang)}</Txt>
                  <Txt w="600" size={18}>{x.time}</Txt>
                  <Txt size={12} muted>{loc(x, 'dayLabel', lang)}</Txt>
                </View>
              </Selectable>
            );
          })}
        </View>

        <Question onY={setY} id="group" done={n > 0} num={4} title={s.ageGroups} />
        <Txt size={13} muted>{s.groupsHint}{d.period && d.shift ? '' : ` ${s.availHint}`}</Txt>
        {mode !== 'offline' && d.period && d.shift ? <Badge label={s.liveSeats} variant="success" icon="check" /> : null}
        {GROUPS.map(g => (
          <View key={g.id} style={{ gap: 12 }}>
            <Ticket g={g} pick sel={d.groups.includes(g.id)} onPress={() => toggleGroup(g.id)} />
            <FullBox g={g} onPick={a => pickAlt(g.id, a)} />
          </View>
        ))}
      </ScrollView>
      <Footer>
        {!ready ? <Txt size={13} muted center>{s.pickHint}</Txt>
          : fullG.length ? <Txt size={13} muted center>{s.fullAt(fullG.map(id => loc(group(id), 'name', lang)).join(s.and))}</Txt>
          : (
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
              <View style={{ flex: 1 }}><Txt size={13} muted lines={1}>{`${names} · ${loc(sh!, 'dayLabel', lang)} ${sh!.time}`}</Txt></View>
              <Txt w="600" size={17}>{fmt(total, lang)}</Txt>
            </View>
          )}
        <Button size="lg" block label={n > 1 ? s.contN(w.kids(n)) : s.cont} iconRight="arrow" disabled={!ready || fullG.length > 0} onPress={next} />
      </Footer>
    </View>
  );
}

function Question({ id, done, num, title, onY }: { id: string; done: boolean; num: number; title: string; onY: (id: string, y: number) => void }) {
  const { c } = useTheme();
  return (
    <View onLayout={e => onY(id, e.nativeEvent.layout.y)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 18 }}>
      <View style={{ width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', backgroundColor: done ? c.primary : c.card, borderWidth: 1, borderColor: done ? 'transparent' : c.border }}>
        {done ? <Icon name="check" size={13} color={c.primaryFg} stroke={3} /> : <Txt w="600" size={12} muted center>{String(num)}</Txt>}
      </View>
      <Txt w="600" size={16}>{title}</Txt>
    </View>
  );
}

function Selectable({ on, onPress, children, style, label }: { on: boolean; onPress: () => void; children: ReactNode; style?: object; label: string }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onPress} accessibilityRole="radio" accessibilityLabel={label} accessibilityState={{ selected: on, checked: on }}
      style={({ pressed }) => [{ borderRadius: RADIUS, borderWidth: on ? 2 : 1, borderColor: on ? c.primary : c.border, backgroundColor: on ? c.accent : c.card, opacity: pressed ? 0.85 : 1 }, style]}>
      {children}
    </Pressable>
  );
}
