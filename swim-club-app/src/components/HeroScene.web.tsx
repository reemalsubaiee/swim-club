import { createElement } from 'react';
import { StyleSheet, View } from 'react-native';
import HERO_HTML from '@/lib/heroHtml';

/* Web: the same three.js scene in an iframe (react-native-webview has no web support).
   No sandbox attribute: a sandboxed srcdoc frame gets an opaque origin and the three.js module import fails. */
export default function HeroScene() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {createElement('iframe', {
        srcDoc: HERO_HTML, title: 'Children diving into the pool', 'aria-hidden': true, tabIndex: -1,
        style: { border: 0, width: '100%', height: '100%', display: 'block', background: '#0b54a3' },
      })}
    </View>
  );
}
