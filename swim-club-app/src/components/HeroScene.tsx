import { StyleSheet, View } from 'react-native';
import { WebView } from 'react-native-webview';
import HERO_HTML from '@/lib/heroHtml';

/* Phones: the three.js scene of children diving runs inside a WebView behind the hero text. */
export default function HeroScene() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <WebView
        source={{ html: HERO_HTML, baseUrl: 'https://localhost/' }}
        originWhitelist={['*']}
        scrollEnabled={false}
        style={{ flex: 1, backgroundColor: '#0b54a3' }}
        containerStyle={{ backgroundColor: '#0b54a3' }}
      />
    </View>
  );
}
