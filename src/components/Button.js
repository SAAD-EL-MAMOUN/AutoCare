import { ActivityIndicator, Pressable, StyleSheet, Text } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { colors } from '../theme';

export default function Button({ title, onPress, icon, busy = false, disabled = false, variant = 'primary' }) {
  const foreground = {
    primary: colors.onAccent,
    secondary: colors.accent,
    danger: colors.danger,
  }[variant];

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ busy, disabled: busy || disabled }}
      disabled={busy || disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button, styles[variant], (pressed || busy || disabled) && styles.inactive,
      ]}
    >
      {busy ? <ActivityIndicator color={foreground} /> : (
        icon && <Ionicons name={icon} size={20} color={foreground} />
      )}
      <Text style={[styles.label, { color: foreground }]}>{title}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primary: { backgroundColor: colors.accent },
  secondary: { backgroundColor: colors.surface, borderColor: colors.line, borderWidth: 1 },
  danger: { backgroundColor: colors.dangerSoft },
  inactive: { opacity: 0.62 },
  label: { fontSize: 15, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
});
