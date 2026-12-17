/* Loading screen shown while the app starts: bubbles rise through pool water.
   Colours follow the phone's light/dark setting (theme tokens), it needs no fonts (so it can show before they load),
   respects "Reduce motion", and fades out when the app is ready. */
import { LinearGradient } from 'expo-linear-gradient';
import { Waves } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '@/lib/theme';

const NATIVE = Platform.OS !== 'web';

/* Fixed layout so every launch looks the same: x = % across, size in pt, time = seconds to rise, delay = seconds. */
const BUBBLES = [
  { x: 8, size: 14, time: 5.2, delay: 0.0, sway: 6 },
  { x: 18, size: 26, time: 6.8, delay: 1.4, sway: 10 },
  { x: 27, size: 10, time: 4.6, delay: 0.6, sway: 5 },
  { x: 36, size: 18, time: 5.9, delay: 2.6, sway: 8 },
  { x: 46, size: 12, time: 4.9, delay: 1.0, sway: 6 },
  { x: 55, size: 30, time: 7.4, delay: 0.3, sway: 12 },
  { x: 64, size: 9, time: 4.3, delay: 2.0, sway: 4 },
  { x: 72, size: 20, time: 6.2, delay: 0.9, sway: 9 },
  { x: 81, size: 13, time: 5.0, delay: 3.1, sway: 6 },
  { x: 90, size: 22, time: 6.5, delay: 1.8, sway: 10 },
  { x: 40, size: 8, time: 4.0, delay: 3.6, sway: 4 },
  { x: 14, size: 16, time: 5.6, delay: 4.2, sway: 7 },
];

function Bubble({ b, height, still, rim, fill, shine }: {
  b: (typeof BUBBLES)[number]; height: number; still: boolean; rim: string; fill: string; shine: string;
}) {
  // start part-way up so the screen is never empty on the first frame
  const [t] = useState(() => new Animated.Value((b.delay / b.time) % 1));
  useEffect(() => {
    if (still) return;
    const start = (b.delay / b.time) % 1;
    // first rise from where it starts, then full rises from the bottom forever
    const first = Animated.timing(t, { toValue: 1, duration: b.time * 1000 * (1 - start), easing: Easing.linear, useNativeDriver: NATIVE });
    const loop = Animated.loop(Animated.sequence([
      Animated.timing(t, { toValue: 0, duration: 0, useNativeDriver: NATIVE }),
      Animated.timing(t, { toValue: 1, duration: b.time * 1000, easing: Easing.linear, useNativeDriver: NATIVE }),
    ]));
    const all = Animated.sequence([first, loop]);
    all.start();
    return () => all.stop();
  }, [t, b, still]);

  const translateY = t.interpolate({ inputRange: [0, 1], outputRange: [0, -(height + b.size * 2)] });
  const translateX = t.interpolate({ inputRange: [0, 0.25, 0.5, 0.75, 1], outputRange: [0, b.sway, 0, -b.sway, 0] });
  const opacity = t.interpolate({ inputRange: [0, 0.08, 0.75, 1], outputRange: [0, 1, 0.8, 0] });
  return (
    <Animated.View style={{
      position: 'absolute', left: `${b.x}%`, bottom: -b.size, width: b.size, height: b.size, borderRadius: b.size / 2,
      borderWidth: b.size > 16 ? 1.5 : 1, borderColor: rim, backgroundColor: fill,
      opacity, transform: [{ translateY }, { translateX }],
    }}>
      {/* small highlight so each circle reads as a bubble */}
      <View style={{ position: 'absolute', top: b.size * 0.18, left: b.size * 0.22, width: b.size * 0.28, height: b.size * 0.28, borderRadius: b.size, backgroundColor: shine }} />
    </Animated.View>
  );
}

export function BubbleLoader({ done, label, onHidden }: { done: boolean; label: string; onHidden: () => void }) {
  const { c, dark } = useTheme();
  const [height, setHeight] = useState(800);
  const [still, setStill] = useState(false);
  const [fade] = useState(() => new Animated.Value(1));
  const [bob] = useState(() => new Animated.Value(0));

  useEffect(() => { AccessibilityInfo.isReduceMotionEnabled().then(setStill).catch(() => {}); }, []);

  // the badge in the middle floats gently, like on the water surface
  useEffect(() => {
    if (still) return;
    const a = Animated.loop(Animated.sequence([
      Animated.timing(bob, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
      Animated.timing(bob, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: NATIVE }),
    ]));
    a.start();
    return () => a.stop();
  }, [bob, still]);

  useEffect(() => {
    if (!done) return;
    Animated.timing(fade, { toValue: 0, duration: 260, useNativeDriver: NATIVE }).start(() => onHidden());
  }, [done, fade, onHidden]);

  // day: deep pool blue on a pale page; night: glowing bubbles in dark water
  const rim = dark ? 'rgba(125,211,252,0.55)' : 'rgba(10,122,173,0.35)';
  const fill = dark ? 'rgba(56,189,248,0.10)' : 'rgba(10,122,173,0.07)';
  const shine = dark ? 'rgba(224,242,254,0.75)' : 'rgba(255,255,255,0.95)';
  const water = dark ? ['rgba(12,42,59,0)', 'rgba(12,42,59,0.9)'] as const : ['rgba(230,244,251,0)', 'rgba(186,230,253,0.85)'] as const;
  const translateY = bob.interpolate({ inputRange: [0, 1], outputRange: [0, -8] });

  return (
    <Animated.View
      pointerEvents={done ? 'none' : 'auto'}
      onLayout={e => setHeight(e.nativeEvent.layout.height)}
      accessible accessibilityRole="progressbar" accessibilityLabel={label} aria-busy
      style={[StyleSheet.absoluteFill, { backgroundColor: c.background, opacity: fade, overflow: 'hidden', zIndex: 10 }]}
    >
      <LinearGradient colors={water} style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '55%' }} />
      {BUBBLES.map((b, i) => <Bubble key={i} b={b} height={height} still={still} rim={rim} fill={fill} shine={shine} />)}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <Animated.View style={{
          width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center',
          backgroundColor: c.primary, transform: [{ translateY }],
          shadowColor: c.primary, shadowOpacity: dark ? 0.6 : 0.35, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 8,
        }}>
          <Waves size={40} color={c.primaryFg} strokeWidth={2.2} />
        </Animated.View>
      </View>
    </Animated.View>
  );
}
