import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from 'react-native';
import { Alert, Button, Card, Field, Footer, Icon, StepHeader, Txt, useToast } from '@/components/ui';
import { fmt, totals } from '@/lib/logic';
import type { OrderError } from '@/lib/remote';
import { useStore } from '@/lib/store';
import { RADIUS, useTheme } from '@/lib/theme';

type Key = 'pname' | 'phone' | 'name' | 'num' | 'exp' | 'cvc';
/** Keeps digits and one leading +, so "+965 5000-1234" is stored as "+96550001234". */
const cleanPhone = (v: string) => v.trim().replace(/(?!^\+)[^\d]/g, '');
/** "+96550001234" -> "+965 5000 1234", "50001234" -> "5000 1234", for reading at a glance. */
const showPhone = (v: string) => {
  const p = cleanPhone(v);
  const m = p.match(/^(\+\d{3})?(\d{4})(\d{4})$/);
  return m ? [m[1], m[2], m[3]].filter(Boolean).join(' ') : p;
};

export default function Pay() {
  const { c } = useTheme(); const toast = useToast();
  const { s, w, lang, cart, bookings, pay, parent } = useStore();
  // Returning parents see their saved details as one line; first-timers fill two short fields.
  const [editing, setEditing] = useState(!parent);
  const [f, setF] = useState<Record<Key, string>>({
    pname: parent?.name ?? '', phone: parent?.phone ?? '', name: parent?.name ?? '', num: '', exp: '', cvc: '',
  });
  const [err, setErr] = useState<Partial<Record<Key, string>>>({});
  const [busy, setBusy] = useState(false);
  const tt = totals(cart, bookings);

  const set = (k: Key, raw: string) => {
    let v = raw;
    if (k === 'num') v = raw.replace(/\D/g, '').slice(0, 19).replace(/(\d{4})(?=\d)/g, '$1 ');
    if (k === 'exp') { const d = raw.replace(/\D/g, '').slice(0, 4); v = d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d; }
    if (k === 'cvc') v = raw.replace(/\D/g, '').slice(0, 4);
    if (k === 'phone') v = raw.replace(/[^\d+\s-]/g, '').slice(0, 18);
    setF(x => ({
      ...x, [k]: v,
      // the card is usually in the parent's name: fill it until they type something different
      ...(k === 'pname' && (x.name === '' || x.name === x.pname) ? { name: v } : {}),
    }));
    if (err[k]) setErr(e => ({ ...e, [k]: undefined }));
  };

  const submit = async () => {
    const e: Partial<Record<Key, string>> = {};
    if (f.pname.trim().length < 2) e.pname = s.eParentName;
    if (!/^\+?\d{8,15}$/.test(cleanPhone(f.phone))) e.phone = s.ePhone;
    if (f.name.trim().length < 2) e.name = s.eName;
    if (f.num.replace(/\D/g, '').length < 13) e.num = s.eNum;
    const m = f.exp.match(/^(\d{2})\/(\d{2})$/);
    if (!m || +m[1] < 1 || +m[1] > 12) e.exp = s.eExp;
    else { const now = new Date(), y = 2000 + +m[2]; if (y < now.getFullYear() || (y === now.getFullYear() && +m[1] < now.getMonth() + 1)) e.exp = s.eExpired; }
    if (!/^\d{3,4}$/.test(f.cvc)) e.cvc = s.eCvc;
    setErr(e);
    if (e.pname || e.phone) setEditing(true);
    if (Object.keys(e).length) return toast(s.checkFields, 'warning');
    setBusy(true);
    await new Promise(r => setTimeout(r, 1200)); // demo: stands in for the payment provider (no real charge)
    const r = await pay({ name: f.pname.trim(), phone: cleanPhone(f.phone) })
      .catch(() => ({ ok: false as const, error: { code: 'UNKNOWN' as const, message: '' } }));
    setBusy(false);
    if (!r.ok) {
      const er = r.error;
      toast(orderErrorText(er), 'warning');
      if (er.code === 'CLASS_FULL') router.back();
      return;
    }
    router.replace('/book/success');
  };

  function orderErrorText(er: OrderError) {
    switch (er.code) {
      case 'CLASS_FULL': return s.eFullNow;
      case 'CHILD_ALREADY_BOOKED': return s.eAlready(er.child);
      case 'AGE_NOT_IN_GROUP': return s.eAge;
      case 'TOO_MANY_CHILDREN': return s.eTooMany(er.max);
      case 'SIGN_IN_REQUIRED': return s.eSignIn;
      default: return s.ePayFailed;
    }
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: c.background }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <StepHeader title={s.payTitle} step={4} />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: 16, gap: 12 }} keyboardShouldPersistTaps="handled">
        <View style={{ backgroundColor: c.foreground, borderRadius: RADIUS, padding: 16, gap: 2 }}>
          <Txt size={13} color={c.background} style={{ opacity: 0.7 }}>{s.totalToPay}</Txt>
          <Txt w="600" size={34} color={c.background}>{fmt(tt.total, lang)}</Txt>
          <Txt size={13} color={c.background} style={{ opacity: 0.75 }}>{`${w.kids(tt.n)} · ${w.classes(cart.length)}${tt.d ? ` · ${s.youSave(fmt(tt.d, lang))}` : ''}`}</Txt>
        </View>

        {editing ? (
          <Card pad style={{ gap: 14 }}>
            <View style={{ gap: 2 }}>
              <Txt w="600" size={16}>{s.yourDetails}</Txt>
              <Txt size={13} muted>{s.detailsHint}</Txt>
            </View>
            <Field label={s.parentName} value={f.pname} onChangeText={v => set('pname', v)} placeholder={s.fullName} error={err.pname} autoComplete="name" />
            <Field label={s.mobile} value={f.phone} onChangeText={v => set('phone', v)} placeholder="+965 5000 0000" error={err.phone} keyboardType="phone-pad" icon="phone" ltr autoComplete="tel" />
          </Card>
        ) : (
          <Pressable onPress={() => setEditing(true)} accessibilityRole="button" accessibilityLabel={`${s.payingAs} ${f.pname}, ${s.change}`}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: RADIUS, borderWidth: 1, borderColor: c.border, backgroundColor: c.card }}>
            <View style={{ width: 36, height: 36, borderRadius: 18, backgroundColor: c.accent, alignItems: 'center', justifyContent: 'center' }}><Icon name="users" size={18} color={c.accentFg} /></View>
            <View style={{ flex: 1 }}>
              <Txt size={12} muted>{s.payingAs}</Txt>
              <Txt w="600" lines={1}>{f.pname}</Txt>
              <Txt size={13} muted>{`⁦${showPhone(f.phone)}⁩`}</Txt>
            </View>
            <Txt w="500" size={14} color={c.primary}>{s.change}</Txt>
          </Pressable>
        )}

        <Card pad style={{ gap: 14 }}>
          <Txt w="600" size={16}>{s.cardDetails}</Txt>
          <Field label={s.nameOnCard} value={f.name} onChangeText={v => set('name', v)} placeholder={s.fullName} error={err.name} autoComplete="name" />
          <Field label={s.cardNum} value={f.num} onChangeText={v => set('num', v)} placeholder="1234 5678 9012 3456" error={err.num} keyboardType="number-pad" icon="card" ltr autoComplete="cc-number" />
          <View style={{ flexDirection: 'row', gap: 12 }}>
            <View style={{ flex: 1 }}><Field label={s.expiry} value={f.exp} onChangeText={v => set('exp', v)} placeholder="MM/YY" error={err.exp} keyboardType="number-pad" ltr autoComplete="cc-exp" /></View>
            <View style={{ flex: 1 }}><Field label={s.cvc} value={f.cvc} onChangeText={v => set('cvc', v)} placeholder="123" error={err.cvc} keyboardType="number-pad" ltr autoComplete="cc-csc" /></View>
          </View>
        </Card>
        <Alert icon="shield" title={s.secure} desc={s.demo} />
      </ScrollView>
      <Footer><Button size="lg" block icon="lock" label={s.payBtn(fmt(tt.total, lang))} onPress={submit} disabled={busy || !cart.length} /></Footer>
      <Modal visible={busy} transparent animationType="fade">
        <View style={{ flex: 1, backgroundColor: c.overlay, alignItems: 'center', justifyContent: 'center' }}>
          <View style={{ backgroundColor: c.popover, borderRadius: RADIUS, borderWidth: 1, borderColor: c.border, paddingVertical: 22, paddingHorizontal: 28, alignItems: 'center', gap: 12 }}>
            <ActivityIndicator color={c.primary} />
            <Txt w="500">{s.processing}</Txt>
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}
