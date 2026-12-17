import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ticket } from '@/components/booking';
import { Alert, Txt } from '@/components/ui';
import { GROUPS } from '@/lib/data';
import { useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

export default function Classes() {
  const { c } = useTheme(); const insets = useSafeAreaInsets(); const { s, startDraft } = useStore();
  return (
    <ScrollView showsVerticalScrollIndicator={false} style={{ flex: 1, backgroundColor: c.background }} contentContainerStyle={{ paddingTop: insets.top + 20, paddingHorizontal: 16, paddingBottom: 130, gap: 12 }}>
      <View style={{ gap: 4, marginBottom: 4 }}>
        <Txt w="700" size={28}>{s.classesTitle}</Txt>
        <Txt muted>{s.classesSub}</Txt>
      </View>
      {GROUPS.map(g => <Ticket key={g.id} g={g} onPress={() => { startDraft({ group: g.id }); router.push('/book/class'); }} />)}
      <Alert variant="accent" icon="sparkles" title={s.famTitle} desc={s.famRule} />
    </ScrollView>
  );
}
