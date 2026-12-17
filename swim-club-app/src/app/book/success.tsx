import { router } from 'expo-router';
import { Fragment, useState } from 'react';
import { Linking, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Alert, Badge, Button, Card, Icon, Sep, Txt } from '@/components/ui';
import { group, shift } from '@/lib/data';
import { comma, fday, fmt, loc, nextSession } from '@/lib/logic';
import { notifSupported } from '@/lib/notify';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function Success() {
  const { c } = useTheme(); const insets = useSafeAreaInsets(); const { s, lang, lastOrder: o, enableReminders } = useStore();
  const [askedAgain, setAskedAgain] = useState(false);
  const leave = (to: '/' | '/bookings') => { router.dismissAll(); router.navigate(to); };
  const turnOn = async () => {
    const ok = await enableReminders();
    if (!ok) { if (askedAgain) Linking.openSettings().catch(() => {}); setAskedAgain(true); }
  };
  if (!o) return null;
  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingTop: insets.top + 36, paddingHorizontal: 16, paddingBottom: insets.bottom + 24, gap: 12 }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: c.successSoft, borderWidth: 2, borderColor: c.success + '55', alignItems: 'center', justifyContent: 'center', marginBottom: 6 }}>
          <Icon name="check" size={36} color={c.success} stroke={3} />
        </View>
        <Txt w="700" size={26} center>{s.paidTitle}</Txt>
        <Txt w="600" size={20} color={c.success} center>{s.paid(fmt(o.total, lang))}</Txt>
        <View style={{ alignSelf: 'center' }}><Badge variant="outline" label={`${s.ref} ${o.ref}${o.discount ? ` · ${s.saved(fmt(o.discount, lang))}` : ''}`} /></View>
      </View>
      <Card style={{ marginTop: 8 }}>
        {o.items.map((b, i) => {
          const g = group(b.group), n = nextSession(b);
          return (
            <Fragment key={b.id}>
              {i > 0 ? <Sep /> : null}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 }}>
                <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: g.color, alignItems: 'center', justifyContent: 'center' }}><Txt w="600" size={16} color="#fff" center>{b.child[0].toUpperCase()}</Txt></View>
                <View style={{ flex: 1 }}>
                  <Txt w="600">{`${b.child} · ${loc(g, 'name', lang)}`}</Txt>
                  <Txt size={13} muted>{`${s.firstClass}: ${n ? `${fday(n, lang)}${comma(lang)} ${shift(b.shift).time}` : '—'}`}</Txt>
                </View>
              </View>
            </Fragment>
          );
        })}
      </Card>
      {!notifSupported ? <Alert variant="accent" icon="bell" title={s.remindersWebTitle} desc={s.remindersOnWeb} />
        : o.reminders ? <Alert variant="success" icon="bell" title={s.remindersTitle} desc={s.remindersOn} />
        : (
          <Alert variant="warning" icon="bell" title={s.remOffTitle} desc={s.remOffDesc}>
            <Button size="sm" label={askedAgain ? s.openSettings : s.turnOnRem} onPress={turnOn} />
          </Alert>
        )}
      <Button size="lg" block label={s.seeBookings} onPress={() => leave('/bookings')} />
      <Button size="lg" block variant="outline" label={s.backHome} onPress={() => leave('/')} />
    </ScrollView>
  );
}
