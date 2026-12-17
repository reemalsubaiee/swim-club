import { Tabs } from 'expo-router';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, Txt, type IconKey } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

interface BarProps { state: { index: number; routes: { key: string; name: string }[] }; navigation: { navigate: (name: string) => void } }

/* Floating shadcn-style tab bar */
function TabBar({ state, navigation }: BarProps) {
  const { c } = useTheme(); const { s, bookings } = useStore(); const insets = useSafeAreaInsets();
  const meta: Record<string, { label: string; icon: IconKey }> = {
    index: { label: s.tabHome, icon: 'home' }, classes: { label: s.tabClasses, icon: 'book' }, bookings: { label: s.tabBookings, icon: 'cal' },
  };
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(insets.bottom, 10), alignItems: 'center' }}>
      <View style={{ flexDirection: 'row', gap: 2, padding: 5, borderRadius: 20, backgroundColor: c.card, borderWidth: 1, borderColor: c.border, shadowColor: '#0F172A', shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 10 }, elevation: 10 }}>
        {state.routes.map((r, i) => {
          const m = meta[r.name]; if (!m) return null;
          const on = state.index === i;
          return (
            <Pressable key={r.key} onPress={() => navigation.navigate(r.name)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={m.label}
              style={{ width: 96, alignItems: 'center', gap: 3, paddingVertical: 7, borderRadius: 15, backgroundColor: on ? c.accent : 'transparent' }}>
              <Icon name={m.icon} size={20} color={on ? c.accentFg : c.mutedFg} />
              <Txt w={on ? '600' : '500'} size={12} color={on ? c.accentFg : c.mutedFg} center>{m.label}</Txt>
              {r.name === 'bookings' && bookings.length > 0 && !on ? (
                <View style={{ position: 'absolute', top: 6, end: 30, width: 9, height: 9, borderRadius: 5, backgroundColor: c.destructive, borderWidth: 2, borderColor: c.card }} />
              ) : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const { c } = useTheme();
  return (
    <Tabs tabBar={(p) => <TabBar {...(p as unknown as BarProps)} />} screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: c.background } }}>
      <Tabs.Screen name="index" />
      <Tabs.Screen name="classes" />
      <Tabs.Screen name="bookings" />
    </Tabs>
  );
}
