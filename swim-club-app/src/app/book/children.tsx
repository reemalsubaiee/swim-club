import { router } from 'expo-router';
import { Pressable, ScrollView, View } from 'react-native';
import { Alert, Button, Card, Field, Footer, Icon, StepHeader, Txt, useToast } from '@/components/ui';
import { GROUPS, group, periodOf, season, shift } from '@/lib/data';
import { childCount, comma, loc, price, range, sLabel, spots, type Kid } from '@/lib/logic';
import { newKid, useStore } from '@/lib/store';
import { RADIUS, useTheme } from '@/lib/theme';

const fits = (k: Kid) => { const g = group(k.group); return k.age >= g.min && k.age <= g.max; };

export default function Children() {
  const { c } = useTheme(); const toast = useToast();
  const { s, w, lang, draft: d, setDraft, kids, setKids, bookings, cart, taken, addToCart } = useStore();
  if (!d.period || !d.shift) return null;
  const se = season(d.season), p = periodOf(d.season, d.period), sh = shift(d.shift);

  const hint = (() => {
    for (const gId of new Set(kids.map(k => k.group))) {
      const free = spots(d.season, d.period!, d.shift!, gId, taken), need = kids.filter(k => k.group === gId).length;
      if (need > free) return s.hNoRoom(loc(group(gId), 'name', lang), w.spots(free));
    }
    if (kids.some(k => !fits(k))) return s.hCheckAge;
    const names = kids.map(k => k.name.trim().toLowerCase());
    if (names.some(x => !x)) return kids.length > 1 ? s.hNameEach : '';
    if (new Set(names).size !== names.length) return s.hDiffNames;
    return '';
  })();
  const ok = kids.length > 0 && !hint && kids.every(k => k.name.trim());

  const update = (i: number, patch: Partial<Kid>) => {
    const next = kids.map((k, j) => (j === i ? { ...k, ...patch } : k));
    setKids(next);
    if (patch.group) setDraft({ ...d, groups: [...new Set(next.map(k => k.group))] });
  };
  const remove = (i: number) => { const next = kids.filter((_, j) => j !== i); setKids(next); setDraft({ ...d, groups: [...new Set(next.map(k => k.group))] }); };
  const addSame = (g: string) => {
    if (kids.filter(k => k.group === g).length + 1 > spots(d.season, d.period!, d.shift!, g, taken)) return toast(s.tNoRoom(loc(group(g), 'name', lang)), 'warning');
    setKids([...kids, newKid(g)]);
  };
  const saved = [...new Map([...bookings, ...cart].map(b => [b.child.toLowerCase(), { name: b.child, age: b.age }])).values()];

  const submit = () => {
    if (!ok) return;
    const clash = kids.find(k => cart.some(x => x.child.toLowerCase() === k.name.trim().toLowerCase() && x.season === d.season));
    if (clash) return toast(s.tAlready(clash.name.trim(), loc(se, 'name', lang)), 'warning');
    const before = childCount(cart);
    const items = kids.map(k => ({ child: k.name.trim(), age: k.age, season: d.season, period: d.period!, shift: d.shift!, group: k.group, price: price(k.group, d.season, d.period!) }));
    addToCart(items);
    const after = childCount([...cart, ...items]);
    setKids([]);
    router.dismissTo('/book/review');
    if (after >= 3 && before < 3) toast(s.t15, 'success');
    else if (after === 2 && before < 2) toast(s.t10, 'success');
    else toast(items.length > 1 ? s.tAddedN(w.kids(items.length)) : s.tAdded1, 'success');
  };

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <StepHeader title={kids.length > 1 ? `${s.childTitle} (${kids.length})` : s.childTitle} step={2} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        <Alert variant="accent" icon="cal" title={`${sLabel(se, lang)} · ${loc(p, 'name', lang)}`} desc={`${loc(sh, 'dayLabel', lang)} · ${sh.time} · ${range(p.start, p.end, lang)}`} />
        {kids.map((k, i) => {
          const g = group(k.group), gn = loc(g, 'name', lang), fit = fits(k);
          const better = GROUPS.find(x => k.age >= x.min && k.age <= x.max);
          const used = kids.filter((_, j) => j !== i).map(x => x.name.trim().toLowerCase());
          const opts = saved.filter(sv => !used.includes(sv.name.toLowerCase()));
          return (
            <Card key={i} pad style={{ gap: 14, borderTopWidth: 3, borderTopColor: g.color }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ paddingHorizontal: 10, height: 26, borderRadius: 999, justifyContent: 'center', backgroundColor: g.color + '22' }}>
                  <Txt w="600" size={12.5} color={g.color}>{`${s.childN(i + 1)} · ${gn} · ${s.agesLower(g.min, g.max)}`}</Txt>
                </View>
                {kids.length > 1 ? <Button variant="ghost" size="icon" icon="trash" a11y={s.removeChild(i + 1)} onPress={() => remove(i)} /> : null}
              </View>
              {opts.length ? (
                <View style={{ gap: 6 }}>
                  <Txt w="500" size={14}>{s.yourKids}</Txt>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {opts.map(sv => {
                      const on = k.name.trim().toLowerCase() === sv.name.toLowerCase();
                      return (
                        <Pressable key={sv.name} onPress={() => update(i, { name: sv.name, age: sv.age })}
                          style={{ height: 32, paddingHorizontal: 12, borderRadius: 999, justifyContent: 'center', borderWidth: 1, borderColor: on ? 'transparent' : c.input, backgroundColor: on ? c.primary : c.card }}>
                          <Txt w="500" size={13} color={on ? c.primaryFg : c.foreground}>{`${sv.name}${comma(lang)} ${sv.age}`}</Txt>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}
              <Field label={s.firstName} value={k.name} onChangeText={v => update(i, { name: v })} placeholder={`${s.eg} ${s.names[i % 4]}`} maxLength={24} />
              <View style={{ gap: 6 }}>
                <Txt w="500" size={14}>{s.age}</Txt>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: c.input, borderRadius: RADIUS, padding: 6 }}>
                  <Button variant="outline" icon="minus" a11y={s.younger} onPress={() => update(i, { age: Math.max(3, k.age - 1) })} style={{ width: 52 }} />
                  <View style={{ alignItems: 'center' }}>
                    <Txt w="600" size={28} center>{String(k.age)}</Txt>
                    <Txt size={12} muted center>{w.years(k.age)}</Txt>
                  </View>
                  <Button variant="outline" icon="plus" a11y={s.older} onPress={() => update(i, { age: Math.min(17, k.age + 1) })} style={{ width: 52 }} />
                </View>
              </View>
              {fit ? <Alert variant="success" icon="checkCircle" title={s.fitOkTitle} desc={s.fitOk(gn, k.age)} />
                : (
                  <Alert variant="warning" icon="alert" title={s.fitBadTitle} desc={s.fitBad(k.name.trim() || s.thisChild, k.age, gn, g.min, g.max)}>
                    {better ? <Button size="sm" label={s.switchTo(loc(better, 'name', lang), better.min, better.max)} onPress={() => {
                      if (spots(d.season, d.period!, d.shift!, better.id, taken) === 0) return toast(s.tFull(loc(better, 'name', lang)), 'warning');
                      update(i, { group: better.id }); toast(s.tSwitched(loc(better, 'name', lang)), 'success');
                    }} /> : null}
                  </Alert>
                )}
            </Card>
          );
        })}
        <View style={{ gap: 6 }}>
          <Txt w="500" size={14}>{s.anotherSame}</Txt>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
            {d.groups.map(g => (
              <Pressable key={g} onPress={() => addSame(g)} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: 999, borderWidth: 1, borderColor: c.input, backgroundColor: c.card }}>
                <Icon name="plus" size={14} /><Txt w="500" size={13}>{loc(group(g), 'name', lang)}</Txt>
              </Pressable>
            ))}
          </View>
        </View>
      </ScrollView>
      <Footer>
        {hint ? <Txt size={13} muted center>{hint}</Txt> : null}
        <Button size="lg" block label={kids.length > 1 ? s.addN(w.kids(kids.length)) : s.addOne} disabled={!ok} onPress={submit} />
      </Footer>
    </View>
  );
}
