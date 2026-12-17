import { Stack } from 'expo-router';
import { useTheme } from '@/lib/theme';

export default function BookLayout() {
  const { c } = useTheme();
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }}>
      <Stack.Screen name="success" options={{ gestureEnabled: false }} />
    </Stack>
  );
}
