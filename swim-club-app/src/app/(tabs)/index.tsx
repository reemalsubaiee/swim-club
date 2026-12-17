import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import HeroScene from '@/components/HeroScene';
import { Alert, Badge, Button, Icon, SectionHead, Txt } from '@/components/ui';
import { CLUB, GROUPS, SEASONS, group, shift, type Season } from '@/lib/data';
import { comma, daysUntil, fday, fmt, loc, nextBooking, range, sLabel, totals } from '@/lib/logic';
import { rng } from '@/lib/range';
import { useStore } from '@/lib/store';
import { RADIUS, useTheme } from '@/lib/theme';

export default function Home() {
  const { c, dark } = useTheme(); const insets = useSafeAreaInsets();
  const { s, w, lang, setLang, rtl, cart, bookings, startDraft } = useStore();
  const nb = nextBooking(bookings); const tt = totals(cart, bookings);
  const book = (opts: { season?: string; group?: string } = {}) => { startDraft(opts); router.push('/book/class'); };
  const until = (d: Date) => { const n = daysUntil(d); return n <= 0 ? s.today : n === 1 ? s.tomorrow : s.inDays(n); };

  return (
    <ScrollView style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingBottom: 120 }} showsVerticalScrollIndicator={false}>
      {/* Hero: 3D pool scene with children diving */}
      <View style={{ height: 560, backgroundColor: '#0b54a3', overflow: 'hidden' }}>
        <HeroScene />
        <LinearGradient pointerEvents="none" style={StyleSheet.absoluteFill}
          colors={['rgba(3,22,52,0.55)', 'rgba(3,22,52,0)', 'rgba(3,22,52,0)', 'rgba(3,22,52,0.85)']} locations={[0, 0.24, 0.44, 1]} />
        <View style={{ position: 'absolute', top: insets.top + 14, left: 16, right: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
            <View style={{ width: 36, height: 36, borderRadius: 10, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' }}><Icon name="wave" size={20} color="#0b5aa3" /></View>
            <Txt w="600" size={17} color="#fff">{CLUB[lang]}</Txt>
          </View>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            <Button variant="glass" size="icon" a11y={s.langLabel} onPress={() => setLang(rtl ? 'en' : 'ar')}>
              <Txt w="600" size={rtl ? 13 : 17} color="#fff" style={{ fontFamily: rtl ? 'Geist_600SemiBold' : 'IBMPlexSansArabic_600SemiBold' }}>{rtl ? 'EN' : 'ع'}</Txt>
            </Button>
            <View>
              <Button variant="glass" size="icon" icon="bell" a11y={s.bellLabel} onPress={() => router.navigate('/bookings')} />
              {bookings.length ? (
                <View style={{ position: 'absolute', top: -3, end: -3, minWidth: 18, height: 18, paddingHorizontal: 4, borderRadius: 9, backgroundColor: c.destructive, alignItems: 'center', justifyContent: 'center' }}>
                  <Txt w="600" size={11} color={c.destructiveFg} center>{String(bookings.length)}</Txt>
                </View>
              ) : null}
            </View>
          </View>
        </View>
        <View style={{ position: 'absolute', left: 20, right: 20, bottom: 56, gap: 12 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', height: 26, paddingHorizontal: 10, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.14)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)' }}>
            <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#4ade80' }} />
            <Txt w="500" size={12} color="#fff">{s.eyebrow}</Txt>
          </View>
          <Txt w="700" size={36} color="#fff" style={{ lineHeight: rtl ? 52 : 38 }}>{s.heroTitle}</Txt>
          <Txt size={15} color="rgba(255,255,255,0.85)" style={{ maxWidth: 300 }}>{s.heroSub}</Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 4 }}>
            <Button variant="white" size="lg" label={s.bookClass} iconRight="arrow" onPress={() => book()} style={{ flex: 1.4 }} />
            <Button variant="whiteOutline" size="lg" label={s.seeClasses} onPress={() => router.navigate('/classes')} style={{ flex: 1 }} />
          </View>
        </View>
      </View>

      {/* Sheet */}
      <View style={{ marginTop: -28, borderTopLeftRadius: 28, borderTopRightRadius: 28, backgroundColor: c.background, paddingTop: 12, paddingHorizontal: 16, gap: 12 }}>
        <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: c.border, marginBottom: 6 }} />
        {cart.length ? (
          <RowCard icon="cal" tint={c.warningSoft} ic={c.warning} title={`${w.kids(tt.n)} · ${fmt(tt.total, lang)}`} small={s.unfinished} onPress={() => router.push('/book/review')} />
        ) : null}
        {nb ? (
          <RowCard primary icon="bell" small={`${s.nextClass} · ${until(nb.d)}`}
            title={`${nb.all.map(b => b.child).join(s.and)} · ${fday(nb.d, lang)}${comma(lang)} ${shift(nb.b.shift).time}`}
            sub={[...new Set(nb.all.map(b => `${loc(group(b.group), 'name', lang)} · ${loc(group(b.group), 'pool', lang)}`))].join('  |  ')} onPress={() => router.navigate('/bookings')} />
        ) : null}

        <View style={{ gap: 10, marginTop: cart.length || nb ? 12 : 0 }}>
          <SectionHead title={s.seasons} right={<Txt size={13} muted>{s.tapToBook}</Txt>} />
          {SEASONS.map(se => <SeasonRow key={se.id} se={se} dark={dark} onPress={() => book({ season: se.id })} />)}
        </View>

        <View style={{ gap: 10, marginTop: 14 }}>
          <SectionHead title={s.byAge} right={<Button variant="ghost" size="sm" label={s.seeAll} iconRight="chev" onPress={() => router.navigate('/classes')} />} />
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {GROUPS.map(g => (
              <Pressable key={g.id} onPress={() => book({ group: g.id })} accessibilityRole="button" accessibilityLabel={loc(g, 'name', lang)}
                style={({ pressed }) => ({ flex: 1, gap: 6, padding: 10, minHeight: 88, borderRadius: RADIUS, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, opacity: pressed ? 0.8 : 1 })}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: g.color }} />
                <Txt w="600" size={18}>{rng(g.min, g.max)}</Txt>
                <Txt size={12} muted lines={2}>{loc(g, 'name', lang)}</Txt>
              </Pressable>
            ))}
          </View>
        </View>

        <View style={{ marginTop: 6 }}><Alert variant="accent" icon="sparkles" title={s.famTitle} desc={s.famRule} /></View>
      </View>
    </ScrollView>
  );

  function SeasonRow({ se, onPress, dark: d }: { se: Season; onPress: () => void; dark: boolean }) {
    const p = se.periods[2];
    return (
      <RowCard icon={se.icon} tint={d ? se.ic + '33' : se.tint} ic={d ? '#E2E8F0' : se.ic} title={sLabel(se, lang)} small=""
        sub={`${range(p.start, p.end, lang)} · ${w.weeks(p.weeks)}`} badge={<Badge label={loc(se, 'tag', lang)} variant={se.hot ? 'warning' : 'success'} />} onPress={onPress} />
    );
  }
}

function RowCard({ icon, tint, ic, title, small, sub, badge, primary, onPress }: {
  icon: 'cal' | 'bell' | 'snow' | 'sprout' | 'sun' | 'moon' | 'star'; tint?: string; ic?: string; title: string; small?: string; sub?: string;
  badge?: React.ReactNode; primary?: boolean; onPress: () => void;
}) {
  const { c } = useTheme();
  const fg = primary ? c.primaryFg : c.foreground, mutedFg = primary ? c.primaryFg + 'CC' : c.mutedFg;
  return (
    <Pressable onPress={onPress} accessibilityRole="button"
      style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderRadius: RADIUS, borderWidth: 1, borderColor: primary ? 'transparent' : c.border, backgroundColor: primary ? c.primary : c.card, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: primary ? 'rgba(255,255,255,0.16)' : tint }}>
        <Icon name={icon} size={22} color={primary ? c.primaryFg : ic} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        {small ? <Txt size={13} color={mutedFg}>{small}</Txt> : null}
        <Txt w="600" size={15} color={fg}>{title}</Txt>
        {sub ? <Txt size={13} color={mutedFg}>{sub}</Txt> : null}
        {badge ? <View style={{ marginTop: 4 }}>{badge}</View> : null}
      </View>
      <Icon name="chev" size={18} color={mutedFg} />
    </Pressable>
  );
}
