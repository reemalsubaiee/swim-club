import { Pressable, View } from 'react-native';
import { CAP, CUR, periodOf, season, shift, type Group } from '@/lib/data';
import { alternatives, loc, price, sLabel, spots, type Alt } from '@/lib/logic';
import { useStore } from '@/lib/store';
import { RADIUS, useTheme } from '@/lib/theme';
import { Alert, Badge, Icon, Txt } from './ui';

/* Age-group "ticket" card (from the brief's 2nd reference), with seat availability when a period and time are chosen. */
export function Ticket({ g, pick, sel, onPress }: { g: Group; pick?: boolean; sel?: boolean; onPress: () => void }) {
  const { c } = useTheme(); const { s, w, lang, draft, taken } = useStore();
  const showAvail = pick && draft.period && draft.shift;
  const free = showAvail ? spots(draft.season, draft.period!, draft.shift!, g.id, taken) : CAP;
  const full = !!showAvail && free === 0;
  const p = pick && draft.period ? periodOf(draft.season, draft.period) : null;
  return (
    <Pressable
      onPress={onPress} accessibilityRole={pick ? 'checkbox' : 'button'} accessibilityState={pick ? { checked: !!sel, disabled: full } : undefined}
      accessibilityLabel={`${loc(g, 'name', lang)}, ${s.ages(g.min, g.max)}${full ? `, ${s.fullTag}` : showAvail ? `, ${s.avail(free)}` : ''}`}
      style={({ pressed }) => ({
        flexDirection: 'row', borderRadius: RADIUS, backgroundColor: g.color, opacity: full ? 0.62 : 1,
        borderBottomLeftRadius: full ? 0 : RADIUS, borderBottomRightRadius: full ? 0 : RADIUS,
        transform: [{ scale: pressed ? 0.99 : 1 }], outlineWidth: 0,
        borderWidth: 2, borderColor: sel ? c.foreground : 'transparent',
      })}
    >
      <View style={{ flex: 1, flexDirection: 'row', gap: 12, padding: 14 }}>
        {pick ? (
          <View style={{ width: 22, height: 22, borderRadius: 6, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.9)', backgroundColor: sel ? '#fff' : 'transparent', alignItems: 'center', justifyContent: 'center', marginTop: 2 }}>
            {full ? <Icon name="lock" size={13} color="#fff" /> : sel ? <Icon name="check" size={14} color={g.color} stroke={3} /> : null}
          </View>
        ) : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w="600" size={18} color="#fff">{loc(g, 'name', lang)}</Txt>
          <Txt w="500" size={13} color="rgba(255,255,255,0.92)">{s.ages(g.min, g.max)} · {w.mins(g.mins)}</Txt>
          <Txt size={13} color="rgba(255,255,255,0.8)">{loc(g, 'focus', lang)}</Txt>
          {showAvail ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, alignSelf: 'flex-start', marginTop: 8, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, backgroundColor: full ? '#fff' : 'rgba(0,0,0,0.16)' }}>
              <View style={{ flexDirection: 'row', gap: 3, direction: 'ltr' }}>
                {Array.from({ length: CAP }, (_, i) => (
                  <View key={i} style={{ width: 6, height: 6, borderRadius: 3, borderWidth: 1.5, borderColor: full ? '#B91C1C' : 'rgba(255,255,255,0.85)', backgroundColor: i < CAP - free ? (full ? '#B91C1C' : '#fff') : 'transparent' }} />
                ))}
              </View>
              <Txt w="500" size={12} lines={1} color={full ? '#7F1D1D' : '#fff'} style={{ flexShrink: 0 }}>{full ? s.fullTag : s.avail(free)}</Txt>
            </View>
          ) : null}
        </View>
      </View>
      {/* perforated divider + price stub */}
      <View style={{ width: 92, alignItems: 'center', justifyContent: 'center', paddingVertical: 10 }}>
        <View style={{ position: 'absolute', start: 0, top: 10, bottom: 10, width: 1.5, justifyContent: 'space-between' }}>
          {Array.from({ length: 12 }, (_, i) => <View key={i} style={{ height: 4, backgroundColor: 'rgba(255,255,255,0.45)' }} />)}
        </View>
        <View style={{ position: 'absolute', start: -8, top: -8, width: 14, height: 14, borderRadius: 7, backgroundColor: c.background }} />
        <View style={{ position: 'absolute', start: -8, bottom: -8, width: 14, height: 14, borderRadius: 7, backgroundColor: c.background }} />
        <Txt w="600" size={24} color="#fff" style={full ? { textDecorationLine: 'line-through' } : undefined}>
          {String(p ? price(g.id, draft.season, draft.period!) : g.weekly)}
        </Txt>
        <Txt w="500" size={11} color="rgba(255,255,255,0.85)" center>{CUR[lang]} {p ? `· ${w.weeks(p.weeks)}` : s.perWeek}</Txt>
      </View>
    </Pressable>
  );
}

export function altLabel(a: { s: string; p: string; sh: string }, cur: { season: string; period: string | null }, lang: 'en' | 'ar') {
  const se = season(a.s), p = periodOf(a.s, a.p), sh = shift(a.sh);
  if (a.s !== cur.season) return `${sLabel(se, lang)} · ${loc(p, 'name', lang)} · ${loc(sh, 'name', lang)}`;
  if (a.p !== cur.period) return `${loc(p, 'name', lang)} · ${loc(sh, 'name', lang)}`;
  return `${loc(sh, 'name', lang)} · ${loc(sh, 'dayLabel', lang)} ${sh.time}`;
}

/* Shown under a full class: why it can't be booked, and where this age group still has room. */
export function FullBox({ g, onPick }: { g: Group; onPick: (a: Alt) => void }) {
  const { c } = useTheme(); const { s, lang, draft, taken } = useStore();
  if (!draft.period || !draft.shift || spots(draft.season, draft.period, draft.shift, g.id, taken) > 0) return null;
  const when = `${loc(periodOf(draft.season, draft.period), 'name', lang)} · ${loc(shift(draft.shift), 'name', lang)}`;
  const alts = alternatives(g.id, draft.season, draft.period, draft.shift, taken);
  return (
    <View style={{ marginTop: -12 }}>
      <Alert variant="default" icon="alert" title={s.fullTitle(loc(g, 'name', lang))} desc={`${s.fullMsg(when)} ${alts.length ? s.availInstead : s.noAlt}`}>
        {alts.map(a => (
          <Pressable key={`${a.s}${a.p}${a.sh}`} onPress={() => onPick(a)} accessibilityRole="button"
            style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 46, paddingHorizontal: 12, borderRadius: RADIUS - 2, borderWidth: 1, borderColor: c.input, backgroundColor: pressed ? c.accent : c.card })}>
            <View style={{ flex: 1 }}><Txt w="500" size={14}>{altLabel(a, draft, lang)}</Txt></View>
            <Badge label={s.left(a.n)} variant="success" />
            <Icon name="chev" size={16} color={c.mutedFg} />
          </Pressable>
        ))}
      </Alert>
    </View>
  );
}
