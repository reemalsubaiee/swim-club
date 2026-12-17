import { Geist_400Regular } from '@expo-google-fonts/geist/400Regular';
import { Geist_500Medium } from '@expo-google-fonts/geist/500Medium';
import { Geist_600SemiBold } from '@expo-google-fonts/geist/600SemiBold';
import { Geist_700Bold } from '@expo-google-fonts/geist/700Bold';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_500Medium } from '@expo-google-fonts/ibm-plex-sans-arabic/500Medium';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Platform, View, useWindowDimensions } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { BubbleLoader } from '@/components/BubbleLoader';
import { ToastProvider } from '@/components/ui';
import { StoreProvider, useStore } from '@/lib/store';
import { useTheme } from '@/lib/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Geist_400Regular, Geist_500Medium, Geist_600SemiBold, Geist_700Bold,
    IBMPlexSansArabic_400Regular, IBMPlexSansArabic_500Medium, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold,
  });
  // the bubble loader needs no fonts, so it replaces the native splash straight away
  useEffect(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <WebFrame>
          <Shell fontsReady={loaded || !!error} />
        </WebFrame>
      </StoreProvider>
    </SafeAreaProvider>
  );
}

/* Shows the bubble loader until fonts and the parent's saved data are in, then fades it out over the app. */
function Shell({ fontsReady }: { fontsReady: boolean }) {
  const { c, dark } = useTheme(); const { rtl, ready, s } = useStore();
  const [loaderGone, setLoaderGone] = useState(false);
  const hideLoader = useCallback(() => setLoaderGone(true), []);
  const appReady = fontsReady && ready;
  return (
    <View style={{ flex: 1, backgroundColor: c.background, direction: rtl ? 'rtl' : 'ltr' }}>
      {appReady && (
        <ToastProvider>
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: c.background } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="book" />
          </Stack>
        </ToastProvider>
      )}
      {!loaderGone && <BubbleLoader done={appReady} label={s.loading} onHidden={hideLoader} />}
      <StatusBar style={dark ? 'light' : 'dark'} />
    </View>
  );
}

/* On a desktop browser, show the app at iPhone 17 Pro size (402 x 874 pt) instead of stretching it. */
function WebFrame({ children }: { children: ReactNode }) {
  const { c } = useTheme(); const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < 520) return <>{children}</>;
  const scale = Math.min(1, (height - 24) / 894);
  return (
    <View style={{ flex: 1, backgroundColor: c.page, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: 422, height: 894, padding: 10, borderRadius: 64, backgroundColor: '#1b1d21', transform: [{ scale }] }}>
        <View style={{ flex: 1, borderRadius: 55, overflow: 'hidden', backgroundColor: c.background }}>{children}</View>
      </View>
    </View>
  );
}
