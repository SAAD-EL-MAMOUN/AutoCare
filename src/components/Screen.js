import { ScrollView, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors } from '../theme';

export function Screen({ children, top = false, bottom = false }) {
  const edges = ['left', 'right'];
  if (top) edges.push('top');
  if (bottom) edges.push('bottom');
  return <SafeAreaView edges={edges} style={styles.screen}>{children}</SafeAreaView>;
}

export function ScrollScreen({ children, top, bottom, contentStyle }) {
  return (
    <Screen top={top} bottom={bottom}>
      <ScrollView
        contentContainerStyle={[styles.content, contentStyle]}
        keyboardShouldPersistTaps="handled"
        automaticallyAdjustKeyboardInsets
      >
        {children}
      </ScrollView>
    </Screen>
  );
}

export const layouts = StyleSheet.create({
  list: { padding: 20, gap: 10, width: '100%', maxWidth: 700, alignSelf: 'center' },
  stack: { gap: 14 },
  title: { color: colors.ink, fontSize: 30, fontWeight: '800', letterSpacing: -0.6 },
  body: { color: colors.muted, fontSize: 15, lineHeight: 22 },
  card: { backgroundColor: colors.surface, borderRadius: 17, borderWidth: 1, borderColor: colors.line, padding: 17 },
});

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  content: { flexGrow: 1, width: '100%', maxWidth: 700, alignSelf: 'center', padding: 20, gap: 18 },
});
