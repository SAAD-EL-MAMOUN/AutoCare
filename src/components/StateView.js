import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import Button from './Button';
import { colors } from '../theme';

export function LoadingView({ message = 'Chargement…' }) {
  return (
    <View accessibilityLiveRegion="polite" style={styles.panel}>
      <ActivityIndicator size="large" color={colors.accent} />
      <Text style={styles.message}>{message}</Text>
    </View>
  );
}

export function ErrorView({ message, onRetry }) {
  return (
    <View accessibilityLiveRegion="polite" style={[styles.panel, styles.error]}>
      <Text style={[styles.message, styles.errorText]}>{message}</Text>
      {onRetry ? <Button title="Réessayer" variant="secondary" onPress={onRetry} /> : null}
    </View>
  );
}

export function EmptyView({ icon, title, message }) {
  return (
    <View style={styles.panel}>
      {icon ? <Ionicons name={icon} size={26} color={colors.accent} /> : null}
      {title ? <Text style={styles.title}>{title}</Text> : null}
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    backgroundColor: colors.surface,
    borderRadius: 14,
    padding: 20,
  },
  title: { textAlign: 'center', color: colors.ink, fontSize: 17, fontWeight: '700' },
  message: { textAlign: 'center', color: colors.muted, fontSize: 14, lineHeight: 20 },
  error: { backgroundColor: colors.dangerSoft },
  errorText: { color: colors.danger },
});
