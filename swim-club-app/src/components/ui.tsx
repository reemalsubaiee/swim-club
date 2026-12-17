/* shadcn/ui-style primitives for React Native: Text, Icon, Button, Card, Badge, Alert, Separator,
   Field, SwitchRow, StepHeader, Footer, Toast and Dialog. Colors come from src/lib/theme.ts tokens. */
import { router } from 'expo-router';
import {
  ArrowRight, Bell, BookOpen, Calendar, CalendarPlus, Check, ChevronLeft, ChevronRight, CircleAlert, CircleCheck, Clock,
  CreditCard, House, Info, Lock, MapPin, Minus, Moon, Phone, Plus, ShieldCheck, Snowflake, Sparkles, Sprout, Star, Sun, Trash2,
  Users, Waves, X, type LucideIcon,
} from 'lucide-react-native';
import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import {
  Animated, Modal, Pressable, Switch, Text, TextInput, View,
  type KeyboardTypeOptions, type StyleProp, type TextStyle, type ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '@/lib/store';
import { RADIUS, fontFor, useTheme, type Weight } from '@/lib/theme';

/* ---------- Text ---------- */
export function Txt({ children, w = '400', size = 15, color, muted, center, lines, style }: {
  children: ReactNode; w?: Weight; size?: number; color?: string; muted?: boolean; center?: boolean; lines?: number; style?: StyleProp<TextStyle>;
}) {
  const { c } = useTheme(); const { lang, rtl } = useStore();
  return (
    <Text numberOfLines={lines} style={[{
      fontFamily: fontFor(lang, w), fontSize: size, lineHeight: Math.round(size * (rtl ? 1.55 : 1.4)),
      color: color ?? (muted ? c.mutedFg : c.foreground), textAlign: center ? 'center' : rtl ? 'right' : 'left',
      writingDirection: rtl ? 'rtl' : 'ltr', letterSpacing: size >= 20 && !rtl ? -0.4 : 0,
    }, style]}>{children}</Text>
  );
}

/* ---------- Icon (Lucide, the set shadcn/ui ships with) ---------- */
const ICONS = {
  arrow: ArrowRight, back: ChevronLeft, chev: ChevronRight, bell: Bell, book: BookOpen, cal: Calendar, calPlus: CalendarPlus,
  check: Check, checkCircle: CircleCheck, alert: CircleAlert, clock: Clock, card: CreditCard, home: House, info: Info, lock: Lock,
  pin: MapPin, minus: Minus, moon: Moon, phone: Phone, plus: Plus, shield: ShieldCheck, snow: Snowflake, sparkles: Sparkles, sprout: Sprout,
  star: Star, sun: Sun, trash: Trash2, users: Users, wave: Waves, x: X,
} satisfies Record<string, LucideIcon>;
export type IconKey = keyof typeof ICONS;
const DIRECTIONAL: IconKey[] = ['arrow', 'back', 'chev'];
export function Icon({ name, size = 18, color, stroke = 2 }: { name: IconKey; size?: number; color?: string; stroke?: number }) {
  const { c } = useTheme(); const { rtl } = useStore();
  const Cmp = ICONS[name];
  return (
    <View style={rtl && DIRECTIONAL.includes(name) ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Cmp size={size} color={color ?? c.foreground} strokeWidth={stroke} />
    </View>
  );
}

/* ---------- Button ---------- */
type Variant = 'default' | 'secondary' | 'outline' | 'ghost' | 'destructive' | 'white' | 'whiteOutline' | 'glass';
export function Button({ label, onPress, variant = 'default', size = 'md', icon, iconRight, disabled, block, style, a11y, children }: {
  label?: string; onPress?: () => void; variant?: Variant; size?: 'sm' | 'md' | 'lg' | 'icon'; icon?: IconKey; iconRight?: IconKey;
  disabled?: boolean; block?: boolean; style?: StyleProp<ViewStyle>; a11y?: string; children?: ReactNode;
}) {
  const { c } = useTheme();
  const v = {
    default: { bg: c.primary, fg: c.primaryFg, bd: 'transparent' },
    secondary: { bg: c.secondary, fg: c.secondaryFg, bd: 'transparent' },
    outline: { bg: c.card, fg: c.foreground, bd: c.input },
    ghost: { bg: 'transparent', fg: c.foreground, bd: 'transparent' },
    destructive: { bg: c.destructive, fg: c.destructiveFg, bd: 'transparent' },
    white: { bg: '#FFFFFF', fg: '#0B2540', bd: 'transparent' },
    whiteOutline: { bg: 'rgba(255,255,255,0.1)', fg: '#FFFFFF', bd: 'rgba(255,255,255,0.4)' },
    glass: { bg: 'rgba(255,255,255,0.18)', fg: '#FFFFFF', bd: 'rgba(255,255,255,0.25)' },
  }[variant];
  const h = { sm: 36, md: 44, lg: 52, icon: 40 }[size];
  return (
    <Pressable
      onPress={onPress} disabled={disabled} accessibilityRole="button" accessibilityLabel={a11y ?? label}
      accessibilityState={{ disabled: !!disabled }}
      style={({ pressed }) => [{
        height: h, minWidth: size === 'icon' ? h : undefined, paddingHorizontal: size === 'icon' ? 0 : size === 'sm' ? 12 : 18,
        borderRadius: size === 'icon' && variant === 'glass' ? h / 2 : size === 'lg' ? RADIUS : RADIUS - 2,
        backgroundColor: v.bg, borderWidth: 1, borderColor: v.bd, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8,
        opacity: disabled ? 0.45 : pressed ? 0.85 : 1, transform: [{ scale: pressed ? 0.98 : 1 }], alignSelf: block ? 'stretch' : undefined,
      }, style]}
    >
      {icon ? <Icon name={icon} color={v.fg} size={size === 'sm' ? 16 : 18} /> : null}
      {label ? <Txt w="500" size={size === 'lg' ? 16 : size === 'sm' ? 14 : 15} color={v.fg} lines={1}>{label}</Txt> : null}
      {children}
      {iconRight ? <Icon name={iconRight} color={v.fg} size={18} /> : null}
    </Pressable>
  );
}

/* ---------- Card, Separator, Badge ---------- */
export function Card({ children, style, pad }: { children: ReactNode; style?: StyleProp<ViewStyle>; pad?: boolean }) {
  const { c } = useTheme();
  return <View style={[{ backgroundColor: c.card, borderRadius: RADIUS, borderWidth: 1, borderColor: c.border, padding: pad ? 16 : 0, overflow: 'hidden' }, style]}>{children}</View>;
}
export function Sep() { const { c } = useTheme(); return <View style={{ height: 1, backgroundColor: c.border }} />; }
export function Badge({ label, variant = 'secondary', icon, tint }: {
  label: string; variant?: 'default' | 'secondary' | 'outline' | 'success' | 'warning' | 'accent'; icon?: IconKey; tint?: string;
}) {
  const { c } = useTheme();
  const v = {
    default: [c.primary, c.primaryFg], secondary: [c.secondary, c.secondaryFg], outline: ['transparent', c.foreground],
    success: [c.successSoft, c.success], warning: [c.warningSoft, c.warning], accent: [c.accent, c.accentFg],
  }[variant];
  const bg = tint ? tint + '22' : v[0], fg = tint ?? v[1];
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, alignSelf: 'flex-start', height: 24, paddingHorizontal: 9, borderRadius: 999, backgroundColor: bg, borderWidth: 1, borderColor: variant === 'outline' ? c.border : 'transparent' }}>
      {icon ? <Icon name={icon} size={12} color={fg} stroke={2.5} /> : null}
      <Txt w="600" size={12} color={fg} lines={1}>{label}</Txt>
    </View>
  );
}

/* ---------- Alert ---------- */
export function Alert({ variant = 'default', icon = 'info', title, desc, children }: {
  variant?: 'default' | 'success' | 'warning' | 'accent'; icon?: IconKey; title: string; desc?: string; children?: ReactNode;
}) {
  const { c } = useTheme();
  const v = {
    default: { bg: c.card, fg: c.foreground, sub: c.mutedFg, bd: c.border },
    success: { bg: c.successSoft, fg: c.success, sub: c.success, bd: c.success + '44' },
    warning: { bg: c.warningSoft, fg: c.warning, sub: c.warning, bd: c.warning + '44' },
    accent: { bg: c.accent, fg: c.accentFg, sub: c.accentFg, bd: c.primary + '40' },
  }[variant];
  return (
    <View style={{ backgroundColor: v.bg, borderColor: v.bd, borderWidth: 1, borderRadius: RADIUS, padding: 14, gap: 10 }}>
      <View style={{ flexDirection: 'row', gap: 10 }}>
        <View style={{ paddingTop: 2 }}><Icon name={icon} size={18} color={v.fg} /></View>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt w="600" size={14} color={v.fg}>{title}</Txt>
          {desc ? <Txt size={13} color={v.sub} style={{ opacity: variant === 'default' ? 1 : 0.9 }}>{desc}</Txt> : null}
        </View>
      </View>
      {children}
    </View>
  );
}

/* ---------- Field (Label + Input + error) ---------- */
export function Field({ label, value, onChangeText, placeholder, error, keyboardType, icon, ltr, autoComplete, maxLength }: {
  label: string; value: string; onChangeText: (v: string) => void; placeholder?: string; error?: string;
  keyboardType?: KeyboardTypeOptions; icon?: IconKey; ltr?: boolean; autoComplete?: 'name' | 'tel' | 'cc-number' | 'cc-exp' | 'cc-csc' | 'off'; maxLength?: number;
}) {
  const { c } = useTheme(); const { lang, rtl } = useStore();
  const [focus, setFocus] = useState(false);
  const bd = error ? c.destructive : focus ? c.ring : c.input;
  return (
    <View style={{ gap: 6 }}>
      <Txt w="500" size={14}>{label}</Txt>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 48, borderWidth: 1, borderColor: bd, borderRadius: RADIUS - 2, backgroundColor: c.card, paddingHorizontal: 12, gap: 8 }}>
        {icon ? <Icon name={icon} size={18} color={c.mutedFg} /> : null}
        <TextInput
          value={value} onChangeText={onChangeText} placeholder={placeholder} placeholderTextColor={c.mutedFg + 'B0'}
          keyboardType={keyboardType} autoComplete={autoComplete} maxLength={maxLength} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          accessibilityLabel={label}
          style={{ flex: 1, fontSize: 16, color: c.foreground, fontFamily: fontFor(lang, '400'), textAlign: ltr ? (rtl ? 'right' : 'left') : rtl ? 'right' : 'left', writingDirection: ltr ? 'ltr' : rtl ? 'rtl' : 'ltr', height: '100%' }}
        />
      </View>
      {error ? <Txt w="500" size={13} color={c.destructive}>{error}</Txt> : null}
    </View>
  );
}

/* ---------- Switch row ---------- */
export function SwitchRow({ label, value, onChange }: { label: string; value: boolean; onChange: () => void }) {
  const { c } = useTheme();
  return (
    <Pressable onPress={onChange} accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value }} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', minHeight: 48, gap: 12 }}>
      <View style={{ flex: 1 }}><Txt size={14}>{label}</Txt></View>
      {/* the whole row is the switch for screen readers; hide the inner control so it isn't announced twice */}
      <View aria-hidden importantForAccessibility="no-hide-descendants" accessibilityElementsHidden>
        <Switch value={value} onValueChange={onChange} trackColor={{ false: c.input, true: c.primary }} thumbColor="#FFFFFF" ios_backgroundColor={c.input} />
      </View>
    </Pressable>
  );
}

/* ---------- Flow header with 4-step progress ---------- */
export function StepHeader({ title, step }: { title: string; step: 1 | 2 | 3 | 4 }) {
  const { c } = useTheme(); const { s } = useStore(); const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingTop: insets.top + 8, paddingHorizontal: 12, paddingBottom: 12, backgroundColor: c.background, borderBottomWidth: 1, borderBottomColor: c.border }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        <Button variant="ghost" size="icon" icon="back" a11y={s.goBack} onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
        <View style={{ flex: 1 }}>
          <Txt w="500" size={12} muted>{s.stepOf(step, s.steps[step - 1])}</Txt>
          <Txt w="600" size={20}>{title}</Txt>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 10, marginHorizontal: 4 }}>
        {s.steps.map((x, i) => (
          <View key={x} style={{ flex: 1, gap: 5 }}>
            <View style={{ height: 4, borderRadius: 2, backgroundColor: i < step ? c.primary : c.secondary }} />
            <Txt w={i === step - 1 ? '600' : '500'} size={11} color={i === step - 1 ? c.foreground : c.mutedFg}>{x}</Txt>
          </View>
        ))}
      </View>
    </View>
  );
}

export function Footer({ children }: { children: ReactNode }) {
  const { c } = useTheme(); const insets = useSafeAreaInsets();
  return (
    <View style={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: Math.max(insets.bottom, 12) + 2, gap: 10, backgroundColor: c.background, borderTopWidth: 1, borderTopColor: c.border }}>
      {children}
    </View>
  );
}

export function SectionHead({ title, right }: { title: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}>
      <Txt w="600" size={17}>{title}</Txt>{right}
    </View>
  );
}

/* ---------- Toast (Sonner style) ---------- */
type Kind = 'default' | 'success' | 'warning';
const ToastCtx = createContext<(msg: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(ToastCtx);
export function ToastProvider({ children }: { children: ReactNode }) {
  const { c } = useTheme(); const insets = useSafeAreaInsets();
  const [msg, setMsg] = useState<{ text: string; kind: Kind } | null>(null);
  const [anim] = useState(() => new Animated.Value(0));
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const show = useCallback((text: string, kind: Kind = 'default') => {
    setMsg({ text, kind });
    if (timer.current) clearTimeout(timer.current);
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, speed: 18, bounciness: 4 }).start();
    timer.current = setTimeout(() => Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(), 2400);
  }, [anim]);
  const color = msg?.kind === 'success' ? c.success : msg?.kind === 'warning' ? c.warning : c.primary;
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg ? (
        <Animated.View pointerEvents="none" accessibilityLiveRegion="polite" style={{
          position: 'absolute', left: 16, right: 16, bottom: insets.bottom + 96, flexDirection: 'row', alignItems: 'center', gap: 10,
          padding: 14, borderRadius: RADIUS, backgroundColor: c.popover, borderWidth: 1, borderColor: c.border,
          shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 8,
          opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }],
        }}>
          <Icon name={msg.kind === 'success' ? 'checkCircle' : msg.kind === 'warning' ? 'alert' : 'info'} color={color} />
          <View style={{ flex: 1 }}><Txt w="500" size={14}>{msg.text}</Txt></View>
        </Animated.View>
      ) : null}
    </ToastCtx.Provider>
  );
}

/* ---------- AlertDialog ---------- */
export function Dialog({ open, title, desc, cancel, confirm, onCancel, onConfirm }: {
  open: boolean; title: string; desc: string; cancel: string; confirm: string; onCancel: () => void; onConfirm: () => void;
}) {
  const { c } = useTheme();
  return (
    <Modal visible={open} transparent animationType="fade" onRequestClose={onCancel}>
      <Pressable onPress={onCancel} style={{ flex: 1, backgroundColor: c.overlay, alignItems: 'center', justifyContent: 'center', padding: 24 }}>
        <Pressable onPress={() => {}} accessibilityRole="alert" style={{ width: '100%', maxWidth: 360, backgroundColor: c.popover, borderRadius: RADIUS + 4, borderWidth: 1, borderColor: c.border, padding: 20, gap: 8 }}>
          <Txt w="600" size={18}>{title}</Txt>
          <Txt size={14} muted>{desc}</Txt>
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
            <Button variant="outline" label={cancel} onPress={onCancel} style={{ flex: 1 }} />
            <Button variant="destructive" label={confirm} onPress={onConfirm} style={{ flex: 1 }} />
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
